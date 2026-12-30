package nacre.runtime

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class GestureBridgeTest {

    private class RecordingEmitter(
        private val preventTypes: Set<String> = emptySet(),
    ) : NativeBridge.Emitter {
        val events = mutableListOf<Triple<String, String, String>>()
        override fun plain(target: Any, type: String) {}
        override fun json(target: Any, type: String, json: String, eventClass: String) {}
        override fun obj(target: Any, type: String, payload: Any, eventClass: String) {}
        override fun plainNow(target: Any, type: String) {}
        override fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean): Boolean {
            events += Triple(type, eventClass, json)
            return type in preventTypes
        }
    }

    @Test
    fun trackerSlotRejectsRecycledAccessAndValidatesArgs() {
        val coordinator = GestureCoordinator(RecordingEmitter())
        val token = Any()

        assertTrue(coordinator.isTrackerActive(token))
        assertThrows(NacreRangeError::class.java) {
            coordinator.validateComputeVelocityArgs(units = 0, maxVelocity = 100f)
        }
        assertThrows(NacreRangeError::class.java) {
            coordinator.validateComputeVelocityArgs(units = 1000, maxVelocity = Float.NaN)
        }
        coordinator.markRecycled(token)
        assertFalse(coordinator.isTrackerActive(token))
        assertThrows(NacreTypeError::class.java) {
            coordinator.ensureActive(token, "computeCurrentVelocity")
        }
    }

    @Test
    fun scaleDetectorRelayTracksSubscriptionsAndCancelableEvents() {
        val emitter = RecordingEmitter(preventTypes = setOf("scale"))
        val coordinator = GestureCoordinator(emitter)
        val fakeTarget = Any()
        val subscribed = HashSet<String>()

        assertTrue(coordinator.subscribeSet(subscribed, "scalebegin", true))
        assertTrue(coordinator.subscribeSet(subscribed, "scale", true))
        assertTrue(coordinator.subscribeSet(subscribed, "scaleend", true))
        assertFalse(coordinator.subscribeSet(subscribed, "tap", true))

        assertTrue(coordinator.emitScaleEvent(fakeTarget, subscribed, "scalebegin", "{}", cancelable = true))
        assertFalse(coordinator.emitScaleEvent(fakeTarget, subscribed, "scale", "{}", cancelable = true))
        coordinator.emitScaleEvent(fakeTarget, subscribed, "scaleend", "{}", cancelable = false)

        assertEquals(listOf("scalebegin", "scale", "scaleend"), emitter.events.map { it.first })
        assertTrue(emitter.events.all { it.second == "ScaleGestureEvent" })
    }
}
