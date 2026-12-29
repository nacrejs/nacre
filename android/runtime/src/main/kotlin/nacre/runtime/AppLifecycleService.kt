// Application-level lifecycle, foreground/background state, memory trim warnings,
// openURL/openSettings, and per-Activity lifecycle / back / configuration bridge.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.content.ActivityNotFoundException
import android.content.ComponentCallbacks2
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.View
import androidx.activity.BackEventCompat
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.util.Consumer
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import org.json.JSONArray
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.util.WeakHashMap

internal class AppLifecycleService(
    private val app: Application,
    private val settle: Settle,
    private val emitter: NativeBridge.Emitter,
    private val onMemoryPressure: () -> Unit = {},
) {
    internal var settingsIntentFactory: (String) -> Intent = { packageName ->
        Intent(
            Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            Uri.fromParts("package", packageName, null),
        ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    internal var openUrlIntentFactory: (String) -> Intent = { url ->
        Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    private inner class Page(activity: ComponentActivity) {
        private val ref = WeakReference(activity)
        val subscribed = mutableSetOf<String>()
        var addingObserver = false
        var backCallbackAdded = false

        fun emit(type: String) {
            val a = ref.get() ?: return
            if (type in subscribed) emitter.plain(a, type)
        }

        val backCallback = object : OnBackPressedCallback(false) {
            override fun handleOnBackStarted(backEvent: BackEventCompat) = emitBack("backstart", backEvent)
            override fun handleOnBackProgressed(backEvent: BackEventCompat) = emitBack("backprogress", backEvent)
            override fun handleOnBackPressed() = emit("back")
            override fun handleOnBackCancelled() = emit("backcancel")
        }

        private fun emitBack(type: String, e: BackEventCompat) {
            if (type !in subscribed) return
            val a = ref.get() ?: return
            val json = JSONObject().put("progress", num(e.progress))
            if (e.swipeEdge == BackEventCompat.EDGE_NONE) {
                json.put("touchX", JSONObject.NULL)
                    .put("touchY", JSONObject.NULL)
                    .put("swipeEdge", "none")
            } else {
                // Native px coordinates (no implicit dp division)
                json.put("touchX", num(e.touchX))
                    .put("touchY", num(e.touchY))
                    .put("swipeEdge", if (e.swipeEdge == BackEventCompat.EDGE_RIGHT) "right" else "left")
            }
            emitter.json(a, type, json.toString(), "BackEvent")
        }

        val lifecycleObserver = LifecycleEventObserver { _, event ->
            if (!addingObserver) lifecycleEvents[event]?.let(::emit)
        }

        val configurationListener = Consumer<Configuration> { emit("configurationchange") }

        val newIntentListener = Consumer<Intent> { intent ->
            val url = intent.data?.toString() ?: return@Consumer
            val a = ref.get() ?: return@Consumer
            if (openUrlSubscribed) emitOpenURL(a, url)
        }

        fun close() {
            backCallback.remove()
            ref.get()?.let { a ->
                a.lifecycle.removeObserver(lifecycleObserver)
                a.removeOnConfigurationChangedListener(configurationListener)
                a.removeOnNewIntentListener(newIntentListener)
            }
            subscribed.clear()
        }
    }

    private val pages = WeakHashMap<Activity, Page>()
    private val startedActivities = LinkedHashSet<Activity>()
    private var recreatingConfig = false
    private var closed = false

    private var trimSubscribed = false
    private var foregroundSubscribed = false
    private var backgroundSubscribed = false
    private var openUrlSubscribed = false

    val isForeground: Boolean
        get() = startedActivities.isNotEmpty() || recreatingConfig

    fun foregroundActivity(): Activity? = startedActivities.lastOrNull()

    private fun componentOf(target: Activity): ComponentActivity = target as? ComponentActivity
        ?: throw NacreTypeError("the activity must extend androidx.activity.ComponentActivity")

    private fun pageOf(target: Activity): Page = pages.getOrPut(target) { Page(componentOf(target)) }

    internal fun isRelaunchAfterUpdate(activity: Activity, intent: Intent): Boolean =
        isRelaunchIntent(intent.flags, activity.referrer?.host)

    internal fun isRelaunchIntent(flags: Int, referrerHost: String?): Boolean =
        flags and Intent.FLAG_ACTIVITY_CLEAR_TASK != 0 && referrerHost == SYSTEM_UI

    private fun emitOpenURL(activity: Activity, url: String) {
        emitter.json(activity, OPEN_URL_EVENT, JSONObject().put("url", url).toString(), OPEN_URL_CLASS)
    }

    private val activityCallbacks = object : Application.ActivityLifecycleCallbacks {
        override fun onActivityPostCreated(activity: Activity, savedInstanceState: Bundle?) {
            if (activity !is NacreActivity) return
            val page = pageOf(activity)
            activity.addOnNewIntentListener(page.newIntentListener)
            if (savedInstanceState != null) return
            val intent = activity.intent ?: return
            if (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
            if (isRelaunchAfterUpdate(activity, intent)) return
            val url = intent.data?.toString() ?: return
            emitOpenURL(activity, url)
        }

        override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {}

        override fun onActivityStarted(activity: Activity) {
            if (closed) return
            val wasForeground = isForeground
            startedActivities += activity
            recreatingConfig = false
            if (!wasForeground && foregroundSubscribed) emitter.plain(app, "foreground")
        }

        override fun onActivityResumed(activity: Activity) {}
        override fun onActivityPaused(activity: Activity) {}

        override fun onActivityStopped(activity: Activity) {
            if (closed) return
            val wasForeground = isForeground
            startedActivities -= activity
            if (activity.isChangingConfigurations) recreatingConfig = true
            if (wasForeground && !isForeground && backgroundSubscribed) emitter.plain(app, "background")
        }

        override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}

        override fun onActivityDestroyed(activity: Activity) {
            startedActivities -= activity
            pages.remove(activity)?.close()
        }
    }

    @Suppress("DEPRECATION")
    private val trimCallbacks = object : ComponentCallbacks2 {
        override fun onTrimMemory(level: Int) {
            if (closed) return
            if (trimSubscribed) {
                emitter.json(app, "trimmemory", JSONObject().put("level", trimLevelName(level)).toString(), "TrimMemoryEvent")
            }
            if (level != ComponentCallbacks2.TRIM_MEMORY_UI_HIDDEN) {
                onMemoryPressure()
            }
        }

        override fun onConfigurationChanged(newConfig: Configuration) {}

        override fun onLowMemory() {
            if (closed) return
            if (trimSubscribed) {
                emitter.json(app, "trimmemory", JSONObject().put("level", "complete").toString(), "TrimMemoryEvent")
            }
            onMemoryPressure()
        }
    }

    init {
        app.registerActivityLifecycleCallbacks(activityCallbacks)
        app.registerComponentCallbacks(trimCallbacks)
    }

    fun packageInfoJson(): String {
        val info = app.packageManager.getPackageInfo(app.packageName, 0)
        return JSONObject()
            .put("packageName", app.packageName)
            .put("versionName", info.versionName ?: JSONObject.NULL)
            .put("versionCode", info.longVersionCode)
            .toString()
    }

    fun openURL(url: String, callId: Int) = launchIntent(openUrlIntentFactory(url), callId)

    fun openSettings(callId: Int) = launchIntent(settingsIntentFactory(app.packageName), callId)

    private fun launchIntent(intent: Intent, callId: Int) {
        val opened = try {
            app.startActivity(intent)
            true
        } catch (_: ActivityNotFoundException) {
            false
        } catch (_: SecurityException) {
            false
        }
        settle.json(callId, opened.toString())
    }

    fun lifecycleState(activity: Activity): String =
        componentOf(activity).lifecycle.currentState.name.lowercase()

    fun handlesBack(activity: Activity): Boolean =
        pages[activity]?.backCallback?.isEnabled ?: false

    fun setHandlesBack(activity: Activity, value: Boolean) {
        val a = componentOf(activity)
        val page = pageOf(activity)
        if (!page.backCallbackAdded) {
            a.onBackPressedDispatcher.addCallback(a, page.backCallback)
            page.backCallbackAdded = true
        }
        page.backCallback.isEnabled = value
    }

    fun configurationJson(activity: Activity): String {
        val res = activity.resources
        val c = res.configuration
        val orientation: Any = when (c.orientation) {
            Configuration.ORIENTATION_PORTRAIT -> "portrait"
            Configuration.ORIENTATION_LANDSCAPE -> "landscape"
            else -> JSONObject.NULL
        }
        fun dpVal(value: Int, undefined: Int): Any = if (value == undefined) JSONObject.NULL else value
        val tags = c.locales.toLanguageTags()
        val locales = JSONArray()
        if (tags.isNotEmpty()) tags.split(',').forEach { locales.put(it) }
        return JSONObject()
            .put("orientation", orientation)
            .put("screenWidthDp", dpVal(c.screenWidthDp, Configuration.SCREEN_WIDTH_DP_UNDEFINED))
            .put("screenHeightDp", dpVal(c.screenHeightDp, Configuration.SCREEN_HEIGHT_DP_UNDEFINED))
            .put("smallestScreenWidthDp", dpVal(c.smallestScreenWidthDp, Configuration.SMALLEST_SCREEN_WIDTH_DP_UNDEFINED))
            .put("density", if (c.densityDpi == Configuration.DENSITY_DPI_UNDEFINED) JSONObject.NULL
                            else num(res.displayMetrics.density))
            .put("fontScale", num(c.fontScale))
            .put("isNightModeActive", c.isNightModeActive)
            .put("locales", locales)
            .put("layoutDirection", if (c.layoutDirection == View.LAYOUT_DIRECTION_RTL) "rtl" else "ltr")
            .toString()
    }

    fun subscribeApp(type: String, on: Boolean): Boolean = when (type) {
        "trimmemory" -> { trimSubscribed = on; true }
        "foreground" -> { foregroundSubscribed = on; true }
        "background" -> { backgroundSubscribed = on; true }
        "openurl" -> { openUrlSubscribed = on; true }
        else -> false
    }

    fun subscribeActivity(target: Activity, type: String, on: Boolean): Boolean {
        val a = componentOf(target)
        val page = pageOf(target)
        val subscribed = page.subscribed
        when (type) {
            "start", "resume", "pause", "stop" -> {
                val before = subscribed.any { it in lifecycleEvents.values }
                if (on) subscribed += type else subscribed -= type
                val after = subscribed.any { it in lifecycleEvents.values }
                if (before != after) {
                    if (after) {
                        page.addingObserver = true
                        try { a.lifecycle.addObserver(page.lifecycleObserver) } finally { page.addingObserver = false }
                    } else {
                        a.lifecycle.removeObserver(page.lifecycleObserver)
                    }
                }
            }
            "back", "backstart", "backprogress", "backcancel" -> {
                if (on && !page.backCallbackAdded) {
                    a.onBackPressedDispatcher.addCallback(a, page.backCallback)
                    page.backCallbackAdded = true
                }
                if (on) subscribed += type else subscribed -= type
            }
            "configurationchange" -> {
                if (on) a.addOnConfigurationChangedListener(page.configurationListener)
                else a.removeOnConfigurationChangedListener(page.configurationListener)
                if (on) subscribed += type else subscribed -= type
            }
            OPEN_URL_EVENT -> {
                if (on) a.addOnNewIntentListener(page.newIntentListener)
                else a.removeOnNewIntentListener(page.newIntentListener)
                if (on) subscribed += type else subscribed -= type
            }
            else -> return false
        }
        return true
    }

    fun close() {
        if (closed) return
        closed = true
        app.unregisterActivityLifecycleCallbacks(activityCallbacks)
        app.unregisterComponentCallbacks(trimCallbacks)
        trimSubscribed = false
        foregroundSubscribed = false
        backgroundSubscribed = false
        openUrlSubscribed = false
        startedActivities.clear()
        recreatingConfig = false
        for (page in pages.values) page.close()
        pages.clear()
    }

    companion object {
        internal const val OPEN_URL_EVENT = "@openurl"
        private const val SYSTEM_UI = "com.android.systemui"
        private const val OPEN_URL_CLASS = "@OpenURLNotice"

        private val lifecycleEvents = mapOf(
            Lifecycle.Event.ON_START to "start",
            Lifecycle.Event.ON_RESUME to "resume",
            Lifecycle.Event.ON_PAUSE to "pause",
            Lifecycle.Event.ON_STOP to "stop",
        )

        private fun num(f: Float): Double = f.toString().toDouble()

        @Suppress("DEPRECATION")
        fun trimLevelName(level: Int): String = when {
            level >= ComponentCallbacks2.TRIM_MEMORY_COMPLETE -> "complete"
            level >= ComponentCallbacks2.TRIM_MEMORY_MODERATE -> "moderate"
            level >= ComponentCallbacks2.TRIM_MEMORY_BACKGROUND -> "background"
            level >= ComponentCallbacks2.TRIM_MEMORY_UI_HIDDEN -> "uiHidden"
            level >= ComponentCallbacks2.TRIM_MEMORY_RUNNING_CRITICAL -> "runningCritical"
            level >= ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW -> "runningLow"
            else -> "runningModerate"
        }
    }
}
