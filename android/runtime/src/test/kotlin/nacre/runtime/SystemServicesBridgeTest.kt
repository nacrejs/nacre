package nacre.runtime

import android.app.Activity
import android.content.Context
import android.view.View
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SystemServicesBridgeTest {

    private class FakeActivity : Activity()

    private class FakeInsetsView(context: Context) : View(context) {
        var installedInsets: OnApplyWindowInsetsListener? = null
        override fun setOnApplyWindowInsetsListener(listener: OnApplyWindowInsetsListener?) {
            installedInsets = listener
        }
    }

    private class RecordingEmitter : NativeBridge.Emitter {
        val events = mutableListOf<String>()
        override fun plain(target: Any, type: String) {
            events += "plain:$type"
        }

        override fun json(target: Any, type: String, json: String, eventClass: String) {
            events += "json:$type:$eventClass:$json"
        }

        override fun obj(target: Any, type: String, payload: Any, eventClass: String) {
            events += "obj:$type:$eventClass"
        }

        override fun plainNow(target: Any, type: String) {
            events += "plainNow:$type"
        }

        override fun jsonNow(
            target: Any,
            type: String,
            json: String,
            eventClass: String,
            cancelable: Boolean,
        ): Boolean = false
    }

    @Test
    fun connectivityBridgeRegistersOnceLazilyAndCleansUpOnUnsubscribeAndClose() {
        val emitter = RecordingEmitter()
        val managerTarget = Any()
        var registerCalls = 0
        var unregisterCalls = 0
        val bridge = ConnectivityBridge(
            emitter = emitter,
            managerTarget = managerTarget,
            registerCallback = {
                registerCalls += 1
                true
            },
            unregisterCallback = {
                unregisterCalls += 1
            },
        )

        assertTrue(bridge.subscribe("available", true))
        assertEquals(1, registerCalls)
        assertTrue(bridge.subscribe("lost", true))
        assertEquals(1, registerCalls)
        assertFalse(bridge.subscribe("unknownEvent", true))

        val net = Any()
        bridge.dispatchAvailable(net)
        bridge.dispatchCapabilitiesChanged(net, Any())
        bridge.dispatchBlockedStatusChanged(net, true)
        bridge.dispatchLost(net)
        assertEquals(
            listOf(
                "obj:available:NetworkEvent",
                "obj:lost:NetworkEvent",
            ),
            emitter.events,
        )

        assertTrue(bridge.subscribe("blockedstatuschange", true))
        assertEquals(1, registerCalls)
        bridge.dispatchBlockedStatusChanged(net, true)
        assertEquals("json:blockedstatuschange:NetworkBlockedEvent:{\"blocked\":true}", emitter.events.last())

        assertTrue(bridge.subscribe("available", false))
        assertTrue(bridge.subscribe("blockedstatuschange", false))
        assertEquals(0, unregisterCalls)
        assertTrue(bridge.subscribe("lost", false))
        assertEquals(1, unregisterCalls)

        // Close unregisters even if listeners remain
        assertTrue(bridge.subscribe("capabilitieschange", true))
        assertEquals(2, registerCalls)
        bridge.dispatchCapabilitiesChanged(net, Any())
        assertEquals("obj:capabilitieschange:NetworkCapabilitiesEvent", emitter.events.last())
        bridge.close()
        assertEquals(2, unregisterCalls)
        // Idempotent second close
        bridge.close()
        assertEquals(2, unregisterCalls)
    }

    @Test
    fun viewEventBridgeInstallsAndRemovesInsetsListenerLazily() {
        val emitter = RecordingEmitter()
        val bridge = ViewEventBridge(emitter)
        val view = FakeInsetsView(FakeActivity())

        assertTrue(bridge.subscribe(view, "insetschange", true))
        assertTrue(view.installedInsets != null)
        assertTrue(bridge.subscribe(view, "insetschange", false))
        assertEquals(null, view.installedInsets)
    }

    @Test
    fun frameCallbackCoordinatorSupportsDispatchAndCancellation() {
        val dispatched = mutableListOf<Pair<Int, Long>>()
        var scheduled = 0
        var canceled = 0
        val coordinator = FrameCallbackCoordinator(
            schedulePlatform = { scheduled += 1 },
            cancelPlatform = { canceled += 1 },
            onFrame = { cbId, nanos -> dispatched += cbId to nanos },
        )

        val token1 = coordinator.post(callbackId = 10)
        val token2 = coordinator.post(callbackId = 20)
        assertEquals(1, scheduled)
        coordinator.remove(token1)
        assertEquals(0, canceled)

        coordinator.dispatchFrame(999_000L)
        assertEquals(listOf(20 to 999_000L), dispatched)

        val token3 = coordinator.post(callbackId = 30)
        assertEquals(2, scheduled)
        coordinator.remove(token3)
        assertEquals(1, canceled)
    }
}
