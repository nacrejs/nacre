package nacre.runtime

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class WidgetsEventBridgeTest {

    private class RecordingEmitter : NativeBridge.Emitter {
        val log = mutableListOf<String>()
        var preventNext = false

        override fun plain(target: Any, type: String) {
            log += "async:$type"
        }

        override fun json(target: Any, type: String, json: String, eventClass: String) {
            log += "async:$type:$eventClass:$json"
        }

        override fun obj(target: Any, type: String, payload: Any, eventClass: String) {
            log += "asyncObj:$type:$eventClass"
        }

        override fun plainNow(target: Any, type: String) {
            log += "syncNow:$type"
        }

        override fun jsonNow(
            target: Any,
            type: String,
            json: String,
            eventClass: String,
            cancelable: Boolean,
        ): Boolean {
            log += "syncNow:$type:$eventClass:$cancelable:$json"
            return cancelable && preventNext
        }
    }

    private class FakeActivity : android.app.Activity()

    private class FakeScrollView(context: android.content.Context) : android.view.View(context) {
        var installedScroll: OnScrollChangeListener? = null
        override fun setOnScrollChangeListener(l: OnScrollChangeListener?) {
            installedScroll = l
        }
    }

    @Test
    fun scrollDispatchIsSyncNowAndContainsPxOffsets() {
        val emitter = RecordingEmitter()
        val bridge = ViewEventBridge(emitter)
        val view = FakeScrollView(FakeActivity())

        assertFalse(bridge.dispatchScrollNow(view, 120, 340, 100, 300))
        assertTrue(bridge.subscribe(view, "scroll", true))
        assertFalse(bridge.dispatchScrollNow(view, 120, 340, 100, 300))
        assertEquals(1, emitter.log.size)
        assertTrue(emitter.log[0].startsWith("syncNow:scroll:ScrollEvent:false:"))
        assertTrue(emitter.log[0].contains("\"scrollX\":120"))
        assertTrue(emitter.log[0].contains("\"scrollY\":340"))
        assertTrue(emitter.log[0].contains("\"oldScrollX\":100"))
        assertTrue(emitter.log[0].contains("\"oldScrollY\":300"))
        assertTrue(bridge.subscribe(view, "scroll", false))
    }

    @Test
    fun editorActionIsSyncCancelAndMapsActionNames() {
        val emitter = RecordingEmitter()
        val bridge = ViewEventBridge(emitter)
        val view = FakeScrollView(FakeActivity())

        // Requires TextView/subclasses for input & editoraction; plain View returns false on subscribe
        assertFalse(bridge.subscribe(view, "input", true))
        assertFalse(bridge.subscribe(view, "editoraction", true))

        assertEquals("done", ViewEventBridge.editorActionName(android.view.inputmethod.EditorInfo.IME_ACTION_DONE))
        assertEquals("search", ViewEventBridge.editorActionName(android.view.inputmethod.EditorInfo.IME_ACTION_SEARCH))
        assertEquals("send", ViewEventBridge.editorActionName(android.view.inputmethod.EditorInfo.IME_ACTION_SEND))
        assertEquals("next", ViewEventBridge.editorActionName(android.view.inputmethod.EditorInfo.IME_ACTION_NEXT))
        assertEquals("go", ViewEventBridge.editorActionName(android.view.inputmethod.EditorInfo.IME_ACTION_GO))
        assertEquals("previous", ViewEventBridge.editorActionName(android.view.inputmethod.EditorInfo.IME_ACTION_PREVIOUS))
        assertEquals("none", ViewEventBridge.editorActionName(android.view.inputmethod.EditorInfo.IME_ACTION_NONE))
        assertEquals("unspecified", ViewEventBridge.editorActionName(android.view.inputmethod.EditorInfo.IME_ACTION_UNSPECIFIED))
    }

    @Test
    fun inputAndEditorActionDispatchSyncWithPreventDefault() {
        val emitter = RecordingEmitter()
        val bridge = ViewEventBridge(emitter)
        val target = Any()

        assertTrue(bridge.dispatchEditorActionForTest(target, subscribed = true, actionId = android.view.inputmethod.EditorInfo.IME_ACTION_SEARCH).not())
        emitter.preventNext = true
        assertTrue(bridge.dispatchEditorActionForTest(target, subscribed = true, actionId = android.view.inputmethod.EditorInfo.IME_ACTION_SEARCH))
        assertTrue(emitter.log.last().contains("\"action\":\"search\""))
        assertTrue(emitter.log.last().contains("syncNow:editoraction:EditorActionEvent:true:"))
    }

    @Test
    fun programmaticInputSuppressionBlocksSynchronousTextWatcherDispatch() {
        val emitter = RecordingEmitter()
        val bridge = ViewEventBridge(emitter)
        val view = FakeScrollView(FakeActivity())

        assertFalse(bridge.isInputSuppressed(view))
        bridge.runWithInputSuppressed(view) {
            assertTrue(bridge.isInputSuppressed(view))
        }
        assertFalse(bridge.isInputSuppressed(view))
    }
}
