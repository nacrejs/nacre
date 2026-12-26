package nacre.runtime

import android.app.Activity
import android.app.Application
import android.content.ActivityNotFoundException
import android.content.ComponentCallbacks
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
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
        var fakeIntent: Intent? = null
        var fakeReferrer: Uri? = null
        override fun isChangingConfigurations(): Boolean = changingConfigs
        override fun getIntent(): Intent? = fakeIntent
        override fun getReferrer(): Uri? = fakeReferrer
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
        override fun json(target: Any, type: String, json: String, eventClass: String) {
            events += "json:$type:$eventClass:$json"
        }
        override fun obj(target: Any, type: String, payload: Any, eventClass: String) {}
        override fun plainNow(target: Any, type: String) {}
        override fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean): Boolean = false
    }

    @Test
    fun openSettingsUsesPackageDetailsIntentAndHandlesErrors() {
        val app = FakeApplication()
        val settle = RecordingSettle()
        val service = AppLifecycleService(app, settle, RecordingEmitter(mutableListOf()))
        val requestedPackages = mutableListOf<String>()
        val fakeIntent = object : Intent() {}
        service.settingsIntentFactory = { pkg ->
            requestedPackages += pkg
            fakeIntent
        }

        service.openSettings(1)
        assertEquals(listOf(1 to "true"), settle.results)
        assertEquals(listOf("com.test.app"), requestedPackages)
        assertEquals(listOf<Intent>(fakeIntent), app.startedIntents)

        app.throwOnStart = ActivityNotFoundException("missing")
        service.openSettings(2)
        assertEquals(2 to "false", settle.results.last())

        app.throwOnStart = SecurityException("denied")
        service.openSettings(3)
        assertEquals(3 to "false", settle.results.last())
        service.close()
    }

    @Test
    fun openUrlStartsNewTaskActivityAndHandlesErrors() {
        val app = FakeApplication()
        val settle = RecordingSettle()
        val service = AppLifecycleService(app, settle, RecordingEmitter(mutableListOf()))
        val urls = mutableListOf<String>()
        val fakeIntent = object : Intent() {}
        service.openUrlIntentFactory = { url ->
            urls += url
            fakeIntent
        }

        service.openURL("https://example.com", 10)
        assertEquals(listOf(10 to "true"), settle.results)
        assertEquals(listOf("https://example.com"), urls)
        assertEquals(listOf<Intent>(fakeIntent), app.startedIntents)

        app.throwOnStart = ActivityNotFoundException("no browser")
        service.openURL("nacre-unknown://test", 11)
        assertEquals(11 to "false", settle.results.last())
        service.close()
    }

    @Test
    fun foregroundAndBackgroundTrackStartedActivitiesAndIgnoreConfigRecreation() {
        val app = FakeApplication()
        val events = mutableListOf<String>()
        val service = AppLifecycleService(app, RecordingSettle(), RecordingEmitter(events))
        val cb = app.lifecycleCallbacks.single()

        assertFalse(service.isForeground)
        assertTrue(service.subscribeApp("foreground", true))
        assertTrue(service.subscribeApp("background", true))

        val a1 = FakeActivity(changingConfigs = false)
        cb.onActivityStarted(a1)
        assertTrue(service.isForeground)
        assertEquals(listOf("foreground"), events)

        // Second activity starting while already foregrounded must not re-emit foreground
        val a2 = FakeActivity(changingConfigs = false)
        cb.onActivityStarted(a2)
        assertTrue(service.isForeground)
        assertEquals(listOf("foreground"), events)

        // First stops -> still foreground because a2 is active
        cb.onActivityStopped(a1)
        assertTrue(service.isForeground)
        assertEquals(listOf("foreground"), events)

        // a2 stops due to configuration change recreation -> must not emit background / foreground
        a2.changingConfigs = true
        cb.onActivityStopped(a2)
        val a3 = FakeActivity(changingConfigs = false)
        cb.onActivityStarted(a3)
        assertTrue(service.isForeground)
        assertEquals(listOf("foreground"), events)

        // Genuine stop of the last activity -> emits background
        cb.onActivityStopped(a3)
        assertFalse(service.isForeground)
        assertEquals(listOf("foreground", "background"), events)
        service.close()
    }

    @Test
    fun relaunchAfterUpdateRecognitionSkipsSystemUiClearTask() {
        val service = AppLifecycleService(FakeApplication(), RecordingSettle(), RecordingEmitter(mutableListOf()))
        assertTrue(service.isRelaunchIntent(Intent.FLAG_ACTIVITY_CLEAR_TASK, "com.android.systemui"))
        assertFalse(service.isRelaunchIntent(0, "com.android.systemui"))
        assertFalse(service.isRelaunchIntent(Intent.FLAG_ACTIVITY_CLEAR_TASK, "com.example.browser"))
        assertFalse(service.isRelaunchIntent(Intent.FLAG_ACTIVITY_CLEAR_TASK, null))
        service.close()
    }
}
