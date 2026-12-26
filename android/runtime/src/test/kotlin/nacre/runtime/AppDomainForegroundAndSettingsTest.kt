package nacre.runtime

import android.app.Activity
import android.app.Application
import android.content.ActivityNotFoundException
import android.content.ComponentCallbacks
import android.content.Intent
import org.junit.Assert.assertEquals
import org.junit.Test

class AppDomainForegroundAndSettingsTest {

    private class FakeApplication : Application() {
        val lifecycleCallbacks = mutableListOf<ActivityLifecycleCallbacks>()
        val startedIntents = mutableListOf<Intent>()
        var throwOnStart: RuntimeException? = null

        override fun getPackageName(): String = "com.test.app"

        override fun registerComponentCallbacks(callback: ComponentCallbacks) {}
        override fun unregisterComponentCallbacks(callback: ComponentCallbacks) {}

        override fun registerActivityLifecycleCallbacks(callback: ActivityLifecycleCallbacks) {
            lifecycleCallbacks += callback
        }

        override fun unregisterActivityLifecycleCallbacks(callback: ActivityLifecycleCallbacks) {
            lifecycleCallbacks.remove(callback)
        }

        override fun startActivity(intent: Intent) {
            throwOnStart?.let { throw it }
            startedIntents += intent
        }
    }

    private class FakeActivity(var changingConfigs: Boolean = false) : Activity() {
        override fun isChangingConfigurations(): Boolean = changingConfigs
    }

    private class RecordingSettle : Settle {
        val results = mutableListOf<Pair<Int, String>>()
        override fun json(callId: Int, json: String) { results += callId to json }
        override fun bytes(callId: Int, data: ByteArray) {}
        override fun obj(callId: Int, value: Any) {}
        override fun reject(callId: Int, name: String, message: String) {}
    }

    private class RecordingEmitter(private val events: MutableList<String>) : NativeBridge.Emitter {
        override fun plain(target: Any, type: String) { events += type }
        override fun json(target: Any, type: String, json: String, eventClass: String) {}
        override fun obj(target: Any, type: String, payload: Any, eventClass: String) {}
        override fun plainNow(target: Any, type: String) {}
        override fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean): Boolean = false
    }

    @Test
    fun openSettingsUsesPackageDetailsIntentAndHandlesErrors() {
        val app = FakeApplication()
        val settle = RecordingSettle()
        val domain = AppDomain(DomainHost(app, settle, RecordingEmitter(mutableListOf())))
        val requestedPackages = mutableListOf<String>()
        val fakeIntent = object : Intent() {}
        domain.settingsIntentFactory = { pkg ->
            requestedPackages += pkg
            fakeIntent
        }

        assertEquals(true, domain.callAsync(app, "openSettings", emptyList<Any?>(), emptyList(), 1))
        assertEquals(listOf(1 to "true"), settle.results)
        assertEquals(listOf("com.test.app"), requestedPackages)
        assertEquals(listOf<Intent>(fakeIntent), app.startedIntents)

        app.throwOnStart = ActivityNotFoundException("missing")
        assertEquals(true, domain.callAsync(app, "openSettings", emptyList<Any?>(), emptyList(), 2))
        assertEquals(2 to "false", settle.results.last())

        app.throwOnStart = SecurityException("denied")
        assertEquals(true, domain.callAsync(app, "openSettings", emptyList<Any?>(), emptyList(), 3))
        assertEquals(3 to "false", settle.results.last())
        domain.close()
    }

    @Test
    fun foregroundAndBackgroundTrackStartedActivitiesAndIgnoreConfigRecreation() {
        val app = FakeApplication()
        val events = mutableListOf<String>()
        val domain = AppDomain(DomainHost(app, RecordingSettle(), RecordingEmitter(events)))
        val cb = app.lifecycleCallbacks.single()

        assertEquals("false", domain.read(app, "isForeground"))
        assertEquals(true, domain.subscribe(app, "foreground", true))
        assertEquals(true, domain.subscribe(app, "background", true))

        val a1 = FakeActivity(changingConfigs = false)
        cb.onActivityStarted(a1)
        assertEquals("true", domain.read(app, "isForeground"))
        assertEquals(listOf("foreground"), events)

        // Second activity starting while already foregrounded must not re-emit foreground
        val a2 = FakeActivity(changingConfigs = false)
        cb.onActivityStarted(a2)
        assertEquals("true", domain.read(app, "isForeground"))
        assertEquals(listOf("foreground"), events)

        // First stops -> still foreground because a2 is active
        cb.onActivityStopped(a1)
        assertEquals("true", domain.read(app, "isForeground"))
        assertEquals(listOf("foreground"), events)

        // a2 stops due to configuration change recreation -> must not emit background / foreground
        a2.changingConfigs = true
        cb.onActivityStopped(a2)
        val a3 = FakeActivity(changingConfigs = false)
        cb.onActivityStarted(a3)
        assertEquals("true", domain.read(app, "isForeground"))
        assertEquals(listOf("foreground"), events)

        // Genuine stop of the last activity -> emits background
        cb.onActivityStopped(a3)
        assertEquals("false", domain.read(app, "isForeground"))
        assertEquals(listOf("foreground", "background"), events)
        domain.close()
    }
}
