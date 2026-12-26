package nacre.runtime

import android.app.Application
import android.content.ComponentCallbacks
import android.content.ComponentCallbacks2
import org.junit.Assert.assertEquals
import org.junit.Test

class AppDomainMemoryPressureTest {

    private class FakeApplication : Application() {
        val componentCallbacks = mutableListOf<ComponentCallbacks>()

        override fun registerComponentCallbacks(callback: ComponentCallbacks) {
            componentCallbacks += callback
        }

        override fun unregisterComponentCallbacks(callback: ComponentCallbacks) {
            componentCallbacks.remove(callback)
        }

        override fun registerActivityLifecycleCallbacks(callback: ActivityLifecycleCallbacks) {}
        override fun unregisterActivityLifecycleCallbacks(callback: ActivityLifecycleCallbacks) {}
    }

    private class NoopSettle : Settle {
        override fun json(callId: Int, json: String) {}
        override fun bytes(callId: Int, data: ByteArray) {}
        override fun obj(callId: Int, value: Any) {}
        override fun reject(callId: Int, name: String, message: String) {}
    }

    private class RecordingEmitter(private val events: MutableList<String>) : NativeBridge.Emitter {
        override fun plain(target: Any, type: String) {}
        override fun json(target: Any, type: String, json: String, eventClass: String) {
            events += "emit:$type:$json"
        }
        override fun obj(target: Any, type: String, payload: Any, eventClass: String) {}
        override fun plainNow(target: Any, type: String) {}
        override fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean): Boolean = false
    }

    @Test
    fun componentCallbacksStayRegisteredAndCloseIsIdempotent() {
        val app = FakeApplication()
        val domain = AppDomain(DomainHost(app, NoopSettle(), RecordingEmitter(mutableListOf())))

        assertEquals(1, app.componentCallbacks.size)

        // Subscribing / unsubscribing trimmemory in JS must not register a duplicate callback
        assertEquals(true, domain.subscribe(app, "trimmemory", true))
        assertEquals(1, app.componentCallbacks.size)
        assertEquals(true, domain.subscribe(app, "trimmemory", false))
        assertEquals(1, app.componentCallbacks.size)

        domain.close()
        assertEquals(0, app.componentCallbacks.size)
        domain.close()
        assertEquals(0, app.componentCallbacks.size)
    }

    @Test
    @Suppress("DEPRECATION")
    fun memoryPressureFiresWithoutJsSubscriptionExceptUiHidden() {
        val app = FakeApplication()
        val log = mutableListOf<String>()
        val domain = AppDomain(DomainHost(app, NoopSettle(), RecordingEmitter(log)) {
            log += "memoryPressure"
        })

        val cb = app.componentCallbacks.single() as ComponentCallbacks2

        // UI_HIDDEN only reports background visibility, not memory pressure
        cb.onTrimMemory(ComponentCallbacks2.TRIM_MEMORY_UI_HIDDEN)
        assertEquals(emptyList<String>(), log)

        val pressureLevels = listOf(
            ComponentCallbacks2.TRIM_MEMORY_RUNNING_MODERATE,
            ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW,
            ComponentCallbacks2.TRIM_MEMORY_RUNNING_CRITICAL,
            ComponentCallbacks2.TRIM_MEMORY_BACKGROUND,
            ComponentCallbacks2.TRIM_MEMORY_MODERATE,
            ComponentCallbacks2.TRIM_MEMORY_COMPLETE,
        )
        for (level in pressureLevels) {
            log.clear()
            cb.onTrimMemory(level)
            assertEquals("Expected memoryPressure without JS listener for level=$level",
                         listOf("memoryPressure"), log)
        }

        log.clear()
        cb.onLowMemory()
        assertEquals(listOf("memoryPressure"), log)

        domain.close()
        log.clear()
        cb.onTrimMemory(ComponentCallbacks2.TRIM_MEMORY_RUNNING_CRITICAL)
        cb.onLowMemory()
        assertEquals(emptyList<String>(), log)
    }

    @Test
    @Suppress("DEPRECATION")
    fun trimmemoryEventIsQueuedBeforeMemoryPressure() {
        val app = FakeApplication()
        val log = mutableListOf<String>()
        val domain = AppDomain(DomainHost(app, NoopSettle(), RecordingEmitter(log)) {
            log += "memoryPressure"
        })

        val cb = app.componentCallbacks.single() as ComponentCallbacks2
        assertEquals(true, domain.subscribe(app, "trimmemory", true))

        cb.onTrimMemory(ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW)
        assertEquals(listOf("emit:trimmemory:{\"level\":\"runningLow\"}", "memoryPressure"), log)

        // UI_HIDDEN still dispatches trimmemory to JS when subscribed, without triggering GC
        log.clear()
        cb.onTrimMemory(ComponentCallbacks2.TRIM_MEMORY_UI_HIDDEN)
        assertEquals(listOf("emit:trimmemory:{\"level\":\"uiHidden\"}"), log)

        // Unsubscribing stops JS emission while keeping memoryPressure active
        log.clear()
        assertEquals(true, domain.subscribe(app, "trimmemory", false))
        cb.onTrimMemory(ComponentCallbacks2.TRIM_MEMORY_COMPLETE)
        assertEquals(listOf("memoryPressure"), log)

        domain.close()
    }
}
