package nacre.runtime

import android.app.Activity
import android.content.Context
import android.view.MotionEvent
import android.view.View
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class TouchBridgeTest {

    private class FakeActivity : Activity()

    private class FakeTouchView(context: Context) : View(context) {
        var installedTouch: OnTouchListener? = null
        var installedLongClick: OnLongClickListener? = null

        override fun setOnTouchListener(l: OnTouchListener?) {
            installedTouch = l
        }

        override fun setOnLongClickListener(l: OnLongClickListener?) {
            installedLongClick = l
        }
    }

    private class RecordingEmitter(
        private val preventTypes: Set<String> = emptySet(),
    ) : NativeBridge.Emitter {
        val log = mutableListOf<Triple<String, String, String>>()
        override fun plain(target: Any, type: String) {
            log += Triple("async", type, "")
        }

        override fun json(target: Any, type: String, json: String, eventClass: String) {
            log += Triple("async-json", type, json)
        }

        override fun obj(target: Any, type: String, payload: Any, eventClass: String) {}

        override fun plainNow(target: Any, type: String) {
            log += Triple("sync", type, "")
        }

        override fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean): Boolean {
            log += Triple("sync-json:$cancelable:$eventClass", type, json)
            return type in preventTypes
        }
    }

    @Test
    fun touchAndLongClickDispatchSynchronouslyWithPreventDefaultAndNativePx() {
        val emitter = RecordingEmitter(preventTypes = setOf("touchstart", "longclick"))
        val bridge = ViewEventBridge(emitter)
        val view = FakeTouchView(FakeActivity())

        // Subscribe touchstart -> installs OnTouchListener
        assertTrue(bridge.subscribe(view, "touchstart", true))
        assertTrue(view.installedTouch != null)

        // Dispatch synthetic down snapshot -> prevented -> returns true
        val downJson = MotionPayload.encode(
            actionIndex = 0,
            downTime = 100L,
            eventTime = 120L,
            pointers = listOf(MotionPayload.Pointer(0, 125f, 240f, 125f, 240f, 1f, 0.2f, 10f, 8f, 10f, 8f, 0f, "finger")),
            history = emptyList(),
        )
        assertTrue(bridge.dispatchTouchJson(view, MotionEvent.ACTION_DOWN, downJson))

        val (channel, type, json) = emitter.log.single()
        assertEquals("sync-json:true:MotionEvent", channel)
        assertEquals("touchstart", type)
        val parsed = JSONObject(json)
        val ptr = parsed.getJSONArray("pointers").getJSONObject(0)
        assertEquals(125.0, ptr.getDouble("x"), 0.001)
        assertEquals(240.0, ptr.getDouble("y"), 0.001)
        assertEquals("finger", ptr.getString("toolType"))

        // Unsubscribed touchmove is skipped and returns false
        emitter.log.clear()
        assertFalse(bridge.dispatchTouchJson(view, MotionEvent.ACTION_MOVE, downJson))
        assertTrue(emitter.log.isEmpty())

        // Subscribe touchend (not in preventTypes) -> dispatches synchronously and returns false
        assertTrue(bridge.subscribe(view, "touchend", true))
        assertFalse(bridge.dispatchTouchJson(view, MotionEvent.ACTION_UP, downJson))
        assertEquals("touchend", emitter.log.single().second)

        // Remove all touch types -> clears OnTouchListener slot
        assertTrue(bridge.subscribe(view, "touchstart", false))
        assertTrue(view.installedTouch != null)
        assertTrue(bridge.subscribe(view, "touchend", false))
        assertNull(view.installedTouch)

        // Long click -> sync cancelable
        emitter.log.clear()
        assertTrue(bridge.subscribe(view, "longclick", true))
        assertTrue(view.installedLongClick != null)
        assertTrue(view.installedLongClick!!.onLongClick(view))
        assertEquals("sync-json:true:Event", emitter.log.single().first)
        assertEquals("longclick", emitter.log.single().second)
        assertTrue(bridge.subscribe(view, "longclick", false))
        assertNull(view.installedLongClick)
    }

    @Test
    fun touchInterceptPolicyEvaluatesModesAndHandler() {
        val holder = object : TouchInterceptable {
            override var touchInterceptMode: TouchInterceptMode = TouchInterceptMode.NONE
            override var touchInterceptHandler: TouchInterceptHandler? = null
        }

        // NONE defers to superIntercept
        assertFalse(evaluateTouchIntercept(holder, false, 0f, 0f, 0f, 0f, 24f))
        assertTrue(evaluateTouchIntercept(holder, true, 0f, 0f, 0f, 0f, 24f))

        // ALWAYS always intercepts
        holder.touchInterceptMode = TouchInterceptMode.ALWAYS
        assertTrue(evaluateTouchIntercept(holder, false, 0f, 0f, 0f, 0f, 24f))

        // VERTICAL intercepts only when |dy| > slop and |dy| > |dx|
        holder.touchInterceptMode = TouchInterceptMode.VERTICAL
        assertFalse(evaluateTouchIntercept(holder, false, 0f, 0f, 10f, 10f, 24f))
        assertFalse(evaluateTouchIntercept(holder, false, 0f, 0f, 60f, 30f, 24f))
        assertTrue(evaluateTouchIntercept(holder, false, 0f, 0f, 10f, 40f, 24f))

        // HORIZONTAL intercepts only when |dx| > slop and |dx| > |dy|
        holder.touchInterceptMode = TouchInterceptMode.HORIZONTAL
        assertFalse(evaluateTouchIntercept(holder, false, 0f, 0f, 10f, 40f, 24f))
        assertTrue(evaluateTouchIntercept(holder, false, 0f, 0f, 40f, 10f, 24f))

        // DRAG intercepts if handler returns true
        holder.touchInterceptMode = TouchInterceptMode.DRAG
        holder.touchInterceptHandler = TouchInterceptHandler { _, _, _ -> true }
        assertTrue(evaluateTouchIntercept(holder, false, 0f, 0f, 0f, 0f, 24f))

        // NONE also invokes touchInterceptHandler when present, intercepting when prevented
        holder.touchInterceptMode = TouchInterceptMode.NONE
        var handlerCalled = false
        holder.touchInterceptHandler = TouchInterceptHandler { _, _, _ ->
            handlerCalled = true
            true
        }
        assertTrue(evaluateTouchIntercept(holder, false, 0f, 0f, 0f, 0f, 24f))
        assertTrue(handlerCalled)

        // When handler returns false under NONE, defer to superIntercept
        holder.touchInterceptHandler = TouchInterceptHandler { _, _, _ -> false }
        assertFalse(evaluateTouchIntercept(holder, false, 0f, 0f, 0f, 0f, 24f))
        assertTrue(evaluateTouchIntercept(holder, true, 0f, 0f, 0f, 0f, 24f))
    }

    @Test
    fun motionPayloadActionIndexAndTouchInterceptPayloadType() {
        assertEquals(0, MotionPayload.actionIndexForMasked(MotionEvent.ACTION_DOWN, 0))
        assertEquals(0, MotionPayload.actionIndexForMasked(MotionEvent.ACTION_UP, 0))
        assertEquals(1, MotionPayload.actionIndexForMasked(MotionEvent.ACTION_POINTER_DOWN, 1))
        assertEquals(2, MotionPayload.actionIndexForMasked(MotionEvent.ACTION_POINTER_UP, 2))
        assertNull(MotionPayload.actionIndexForMasked(MotionEvent.ACTION_MOVE, 0))
        assertNull(MotionPayload.actionIndexForMasked(MotionEvent.ACTION_CANCEL, 0))

        assertEquals("touchstart", ViewEventBridge.touchEventName(MotionEvent.ACTION_DOWN))
        assertEquals("touchmove", ViewEventBridge.touchEventName(MotionEvent.ACTION_MOVE))
        assertEquals("touchend", ViewEventBridge.touchEventName(MotionEvent.ACTION_UP))
        assertEquals("touchcancel", ViewEventBridge.touchEventName(MotionEvent.ACTION_CANCEL))
    }

    @Test
    fun touchListenerTakesOverGestureOnDownWhenNotPrevented() {
        val emitter = RecordingEmitter(preventTypes = emptySet())
        val bridge = ViewEventBridge(emitter)
        var onTouchEventCalls = 0
        val view = FakeTouchView(FakeActivity())
        val downJson = MotionPayload.encode(
            actionIndex = 0,
            downTime = 100L,
            eventTime = 120L,
            pointers = listOf(MotionPayload.Pointer(0, 10f, 20f, 10f, 20f, 1f, 0f, 0f, 0f, 0f, 0f, 0f, "finger")),
            history = emptyList(),
        )

        assertTrue(bridge.subscribe(view, "touchstart", true))
        val consumed = bridge.handleTouchEvent(view, MotionEvent.ACTION_DOWN, downJson) {
            onTouchEventCalls++
            false
        }
        assertTrue(consumed)
        assertEquals(1, onTouchEventCalls)

        // When prevented, native fallback is skipped
        val emitterPrevent = RecordingEmitter(preventTypes = setOf("touchstart"))
        val bridgePrevent = ViewEventBridge(emitterPrevent)
        var fallbackOnPrevented = 0
        assertTrue(bridgePrevent.subscribe(view, "touchstart", true))
        assertTrue(bridgePrevent.handleTouchEvent(view, MotionEvent.ACTION_DOWN, downJson) {
            fallbackOnPrevented++
            true
        })
        assertEquals(0, fallbackOnPrevented)
    }
}
