package nacre.runtime

import android.app.Activity
import android.app.Application
import android.content.ComponentCallbacks
import android.content.Context
import android.view.View
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class CoreBaseAndViewEventTest {

    private class FakeApp : Application() {
        override fun registerActivityLifecycleCallbacks(callback: ActivityLifecycleCallbacks) {}
        override fun unregisterActivityLifecycleCallbacks(callback: ActivityLifecycleCallbacks) {}
        override fun registerComponentCallbacks(callback: ComponentCallbacks) {}
        override fun unregisterComponentCallbacks(callback: ComponentCallbacks) {}
    }

    private class FakeActivity : Activity()

    private class FakeView(context: Context) : View(context) {
        var installedClick: OnClickListener? = null
        var installedFocus: OnFocusChangeListener? = null
        val installedLayout = mutableListOf<OnLayoutChangeListener>()

        override fun setOnClickListener(l: OnClickListener?) {
            installedClick = l
        }

        override fun setOnFocusChangeListener(l: OnFocusChangeListener?) {
            installedFocus = l
        }

        override fun addOnLayoutChangeListener(listener: OnLayoutChangeListener) {
            installedLayout += listener
        }

        override fun removeOnLayoutChangeListener(listener: OnLayoutChangeListener) {
            installedLayout -= listener
        }
    }

    private class RecordingEmitter : NativeBridge.Emitter {
        val log = mutableListOf<String>()
        override fun plain(target: Any, type: String) { log += "async:$type" }
        override fun json(target: Any, type: String, json: String, eventClass: String) { log += "async-json:$type" }
        override fun obj(target: Any, type: String, payload: Any, eventClass: String) {}
        override fun plainNow(target: Any, type: String) { log += "sync:$type" }
        override fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean): Boolean {
            log += "sync-json:$type:$cancelable"
            return false
        }
    }

    private class NoopSettle : Settle {
        override fun json(callId: Int, json: String) {}
        override fun bytes(callId: Int, data: ByteArray) {}
        override fun obj(callId: Int, value: Any) {}
        override fun reject(callId: Int, name: String, message: String) {}
    }

    @Test
    fun nativeBridgeInternOwnedAndForgetActivityCleansUpAndNotifiesIds() {
        val forgotten = mutableListOf<Long>()
        val bridge = NativeBridge(FakeApp(), NoopSettle(), RecordingEmitter(), onIdsForgotten = { ids ->
            forgotten.addAll(ids)
        })

        val act = FakeActivity()
        val actId = bridge.intern(act)
        val view = FakeView(act)
        val viewId = bridge.internOwned(view, actId)

        assertTrue(actId > 0L)
        assertNotEquals(actId, viewId)
        assertEquals(actId, bridge.intern(act))
        assertEquals(viewId, bridge.intern(view))
        assertSame(view, bridge.objectFor(viewId))

        bridge.retain(actId)
        bridge.retain(viewId)
        assertFalse(bridge.isGone(act))
        assertFalse(bridge.isGone(view))

        bridge.forgetActivity(act)

        assertTrue(bridge.isGone(act))
        assertTrue(bridge.isGone(view))
        assertNull(bridge.objectFor(actId))
        assertNull(bridge.objectFor(viewId))
        assertTrue(forgotten.contains(actId))
        assertTrue(forgotten.contains(viewId))
    }

    @Test
    fun viewEventBridgeLazilyAttachesListenersAndDispatchesExpectedChannels() {
        val emitter = RecordingEmitter()
        val viewBridge = ViewEventBridge(emitter)
        val view = FakeView(FakeActivity())

        // Subscribe & trigger click (async)
        assertTrue(viewBridge.subscribe(view, "click", true))
        assertTrue(view.installedClick != null)
        view.installedClick!!.onClick(view)
        assertEquals(listOf("async:click"), emitter.log)
        assertTrue(viewBridge.subscribe(view, "click", false))
        assertNull(view.installedClick)

        // Focus & blur share a single OnFocusChangeListener slot
        emitter.log.clear()
        assertTrue(viewBridge.subscribe(view, "focus", true))
        assertTrue(view.installedFocus != null)
        view.installedFocus!!.onFocusChange(view, true)
        view.installedFocus!!.onFocusChange(view, false)
        // blur was not subscribed yet, so only focus emitted
        assertEquals(listOf("async:focus"), emitter.log)

        assertTrue(viewBridge.subscribe(view, "blur", true))
        view.installedFocus!!.onFocusChange(view, false)
        assertEquals(listOf("async:focus", "async:blur"), emitter.log)

        // Removing only focus keeps listener installed for blur; removing blur cleans up slot
        assertTrue(viewBridge.subscribe(view, "focus", false))
        assertTrue(view.installedFocus != null)
        assertTrue(viewBridge.subscribe(view, "blur", false))
        assertNull(view.installedFocus)

        // Layout dispatches synchronously (plainNow)
        emitter.log.clear()
        assertTrue(viewBridge.subscribe(view, "layout", true))
        assertEquals(1, view.installedLayout.size)
        view.installedLayout.single().onLayoutChange(view, 0, 0, 100, 50, 0, 0, 0, 0)
        assertEquals(listOf("sync:layout"), emitter.log)
        assertTrue(viewBridge.subscribe(view, "layout", false))
        assertTrue(view.installedLayout.isEmpty())

        // Unknown event returns false so JS handles it as a custom event
        assertFalse(viewBridge.subscribe(view, "custom_js_event", true))
    }
}
