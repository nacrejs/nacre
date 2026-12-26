// The App layer: application's package info, openURL(), trimmemory; the activity lifecycle, back,
// configuration, being opened by a link. The JS side is in builtin/parts/33-app.js.
//
// The runtime lives and dies with the App; activities come and go, there may be several at once or
// none at all:
// - App-wide matters do not go through an activity. JS's application is bound to this process's
//   Application object (construct returns the App itself), and package info, openURL() and memory
//   warnings all use the App-level context.
// - An activity's own matters (lifecycle, back, configuration changes, incoming links) are stored
//   per activity.
//
// The capabilities on an activity all come from AndroidX's ComponentActivity (Lifecycle,
// OnBackPressedDispatcher, listeners for configuration changes and new intents), so the host shell
// must inherit from it. It only tells JS what happened in the system and makes no decisions for JS:
// whether to handle the back key is written by JS into handlesBack in advance, and native answers
// accordingly.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.content.ActivityNotFoundException
import android.content.ComponentCallbacks2
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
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

internal class AppDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Activity::class.java to "Activity",
        Application::class.java to "Application",
    )

    // 33-app.js calls new once at startup, binding JS's application to the App itself: from then on
    // events native sends to the App arrive at application, and calls on application come here
    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? =
        if (className == "Application") host.app else null

    // ---- Activities ----

    // There may be several activities at once or none at all, so this group's state is stored per
    // activity. The keys are weak references, and Page only holds the activity weakly too. But once
    // the back callback Page holds has been handed to the activity (handlesBack was written), it
    // holds the activity through the system's back dispatcher: the value holds the key, so this
    // entry never goes away by itself. So it is removed when the activity is destroyed (see
    // onActivityDestroyed below)
    private val pages = WeakHashMap<Activity, Page>()

    private fun componentOf(target: Activity): ComponentActivity = target as? ComponentActivity
        ?: throw NacreTypeError("the activity must extend androidx.activity.ComponentActivity")

    private fun pageOf(target: Activity): Page = pages.getOrPut(target) { Page(componentOf(target)) }

    private inner class Page(activity: ComponentActivity) {
        private val ref = WeakReference(activity)

        // Events native really sends: only sent when someone subscribed
        val subscribed = mutableSetOf<String>()

        fun emit(type: String) {
            val a = ref.get() ?: return
            if (type in subscribed) host.emitter.plain(a, type)
        }

        // ---- Back: handlesBack is whether this callback is enabled ----
        //
        // The system needs to know whether the App handles back before the gesture starts (the
        // predictive back animation is chosen up front), so it cannot wait for JS to answer on the
        // spot; JS sets it in advance. Disabled by default: the system handles back its own way
        val backCallback = object : OnBackPressedCallback(false) {
            override fun handleOnBackStarted(backEvent: BackEventCompat) = emitBack("backstart", backEvent)
            override fun handleOnBackProgressed(backEvent: BackEventCompat) = emitBack("backprogress", backEvent)
            override fun handleOnBackPressed() = emit("back")
            override fun handleOnBackCancelled() = emit("backcancel")
        }
        var backCallbackAdded = false

        // The finger position is passed in dp. Things without an edge (EDGE_NONE), such as pressing
        // the back key, have no finger and pass null
        private fun emitBack(type: String, e: BackEventCompat) {
            if (type !in subscribed) return
            val a = ref.get() ?: return
            val json = JSONObject().put("progress", num(e.progress))
            if (e.swipeEdge == BackEventCompat.EDGE_NONE) {
                json.put("touchX", JSONObject.NULL).put("touchY", JSONObject.NULL).put("swipeEdge", "none")
            } else {
                val density = num(a.resources.displayMetrics.density)
                json.put("touchX", num(e.touchX) / density)
                    .put("touchY", num(e.touchY) / density)
                    .put("swipeEdge", if (e.swipeEdge == BackEventCompat.EDGE_RIGHT) "right" else "left")
            }
            host.emitter.json(a, type, json.toString(), "BackEvent")
        }

        // ---- Lifecycle ----

        // addObserver immediately replays events that already happened to a new observer; those are
        // not "happening now", so they are not sent
        var addingObserver = false
        val lifecycleObserver = LifecycleEventObserver { _, event ->
            if (!addingObserver) lifecycleEvents[event]?.let(::emit)
        }

        // ---- Configuration changes, links received while running ----

        val configurationListener = Consumer<Configuration> { emit("configurationchange") }

        val newIntentListener = Consumer<Intent> { intent ->
            val url = intent.data?.toString() ?: return@Consumer
            val a = ref.get() ?: return@Consumer
            if (OPEN_URL_EVENT in subscribed) emitOpenURL(a, url)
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

    // From Android 17: after an App in the foreground is updated, the system UI
    // (PackageUpdateActivity in com.android.systemui) relaunches the activity with the task's
    // original intent plus FLAG_ACTIVITY_CLEAR_TASK, still carrying the original link (measured).
    // It is recognized by two things: the task was cleared and rebuilt, and the opener is the
    // system UI (referrer). When the original intent itself carries EXTRA_REFERRER, the referrer is
    // that one, it cannot be recognized, and the event is sent as usual
    private fun isRelaunchAfterUpdate(activity: Activity, intent: Intent): Boolean =
        intent.flags and Intent.FLAG_ACTIVITY_CLEAR_TASK != 0 && activity.referrer?.host == SYSTEM_UI

    // The activity that received the link: sent on that activity; 33-app.js turns it into openurl
    // on application, with the activity attached
    private fun emitOpenURL(activity: Activity, url: String) {
        host.emitter.json(activity, OPEN_URL_EVENT, JSONObject().put("url", url).toString(), OPEN_URL_CLASS)
    }

    // ---- The link an activity carries when it is created ----
    //
    // The address carried on a cold start (or when opened by a link while no activity exists) also
    // goes through openurl: sent when the activity is created, on the next turn, after
    // activitycreate (dispatched synchronously), so a listener subscribed inside an activitycreate
    // listener receives it. JS has not subscribed yet at that point, so subscription is not
    // checked; if nobody subscribed, JS drops it. Activities the system recreates do not count
    // (they still carry the original link; this is not a new opening):
    // - savedInstanceState is not null (an activity the system restored after the process was
    //   killed)
    // - the intent carries FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY (coming back from Recents)
    // - recreated after a system update (isRelaunchAfterUpdate)
    private val startedActivities = LinkedHashSet<Activity>()
    private var recreatingConfig = false
    private var foregroundSubscribed = false
    private var backgroundSubscribed = false

    private fun isForegroundNow(): Boolean = startedActivities.isNotEmpty() || recreatingConfig

    private val activityCallbacks = object : Application.ActivityLifecycleCallbacks {
        override fun onActivityPostCreated(activity: Activity, savedInstanceState: Bundle?) {
            if (activity !is NacreActivity || savedInstanceState != null) return
            val intent = activity.intent ?: return
            if (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
            if (isRelaunchAfterUpdate(activity, intent)) return
            val url = intent.data?.toString() ?: return
            emitOpenURL(activity, url)
        }
        override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {}
        override fun onActivityStarted(activity: Activity) {
            if (closed) return
            val wasForeground = isForegroundNow()
            startedActivities += activity
            recreatingConfig = false
            if (!wasForeground && foregroundSubscribed) host.emitter.plain(host.app, "foreground")
        }
        override fun onActivityResumed(activity: Activity) {}
        override fun onActivityPaused(activity: Activity) {}
        override fun onActivityStopped(activity: Activity) {
            if (closed) return
            if (!startedActivities.remove(activity)) return
            if (startedActivities.isEmpty()) {
                if (activity.isChangingConfigurations) {
                    recreatingConfig = true
                } else {
                    recreatingConfig = false
                    if (backgroundSubscribed) host.emitter.plain(host.app, "background")
                }
            }
        }
        override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
        // Activity destroyed: remove its state and detach its callbacks. Done at the end of the
        // queue: JS reads handlesBack once more after activitydestroy has been dispatched (kept in
        // JS, see 33-app.js), and the order of the callbacks is not guaranteed
        override fun onActivityDestroyed(activity: Activity) {
            if (!closed && startedActivities.remove(activity) && startedActivities.isEmpty()) {
                if (!activity.isChangingConfigurations) {
                    recreatingConfig = false
                    if (backgroundSubscribed) host.emitter.plain(host.app, "background")
                }
            } else if (!closed && recreatingConfig && startedActivities.isEmpty() && !activity.isChangingConfigurations) {
                recreatingConfig = false
                if (backgroundSubscribed) host.emitter.plain(host.app, "background")
            }
            if (activity !is NacreActivity) return
            mainHandler.post { pages.remove(activity)?.close() }
        }
    }

    private val mainHandler by lazy { Handler(Looper.getMainLooper()) }

    private var closed = false
    private var trimSubscribed = false
    private val trimCallbacks = object : ComponentCallbacks2 {
        override fun onTrimMemory(level: Int) {
            if (closed) return
            if (trimSubscribed) {
                host.emitter.json(host.app, "trimmemory", JSONObject().put("level", trimLevelName(level)).toString(),
                                  "TrimMemoryEvent")
            }
            if (level != ComponentCallbacks2.TRIM_MEMORY_UI_HIDDEN) {
                host.onMemoryPressure()
            }
        }
        override fun onConfigurationChanged(newConfig: Configuration) {}
        @Deprecated("Deprecated in Java")
        override fun onLowMemory() {
            if (!closed) host.onMemoryPressure()
        }
    }

    // Always registered so V8 collects on system memory pressure even if JS did not subscribe to
    // trimmemory. When JS does subscribe, its event is queued first so listeners can drop caches
    // before V8 runs GC
    init {
        host.app.registerActivityLifecycleCallbacks(activityCallbacks)
        host.app.registerComponentCallbacks(trimCallbacks)
    }

    // ---- Properties, methods, events ----

    override fun read(target: Any, name: String): String? = when (target) {
        is Activity -> when (name) {
            "lifecycleState" -> JSONObject.quote(componentOf(target).lifecycle.currentState.name.lowercase())
            "configuration" -> configurationJson(target)
            "handlesBack" -> pageOf(target).backCallback.isEnabled.toString()
            else -> null
        }
        is Application -> when (name) {
            "packageInfo" -> packageInfoJson()
            "isForeground" -> isForegroundNow().toString()
            else -> null
        }
        else -> null
    }

    override fun write(target: Any, name: String, value: Any?): Boolean {
        if (target !is Activity || name != "handlesBack") return false
        if (value !is Boolean) throw NacreTypeError("handlesBack: expected a boolean")
        val page = pageOf(target)
        if (!page.backCallbackAdded) {
            componentOf(target).onBackPressedDispatcher.addCallback(page.backCallback)
            page.backCallbackAdded = true
        }
        page.backCallback.isEnabled = value
        return true
    }

    internal var settingsIntentFactory: (String) -> Intent = { packageName ->
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    // openURL / openSettings: opened with the App's context, not through an activity
    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is Application) return false
        val intent = when (name) {
            "openURL" -> {
                val url = args.getOrNull(0) as? String ?: throw NacreTypeError("openURL: expected a string")
                // The opened App goes into its own task instead of stacking on this App's
                // activities (opening from the App's context also requires this flag)
                Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            "openSettings" -> settingsIntentFactory(target.packageName)
            else -> return false
        }
        val opened = try {
            target.startActivity(intent)
            true
        } catch (e: ActivityNotFoundException) {
            false
        } catch (e: SecurityException) {
            false
        }
        host.settle.json(callId, opened.toString())
        return true
    }

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (target is Application) {
            return when (type) {
                "trimmemory" -> { trimSubscribed = on; true }
                "foreground" -> { foregroundSubscribed = on; true }
                "background" -> { backgroundSubscribed = on; true }
                else -> false
            }
        }
        if (target !is Activity) return false
        val a = componentOf(target)
        val page = pageOf(target)
        val subscribed = page.subscribed
        when (type) {
            "start", "resume", "pause", "stop" -> {
                val before = subscribed.any { it in lifecycleEvents.values }
                if (on) subscribed += type else subscribed -= type
                val after = subscribed.any { it in lifecycleEvents.values }
                if (!before && after) {
                    page.addingObserver = true
                    try { a.lifecycle.addObserver(page.lifecycleObserver) } finally { page.addingObserver = false }
                } else if (before && !after) {
                    a.lifecycle.removeObserver(page.lifecycleObserver)
                }
            }
            "back", "backstart", "backprogress", "backcancel" -> {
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

    override fun close() {
        if (closed) return
        closed = true
        host.app.unregisterActivityLifecycleCallbacks(activityCallbacks)
        host.app.unregisterComponentCallbacks(trimCallbacks)
        trimSubscribed = false
        foregroundSubscribed = false
        backgroundSubscribed = false
        startedActivities.clear()
        recreatingConfig = false
        for (page in pages.values) page.close()
        pages.clear()
    }

    private fun packageInfoJson(): String {
        val app = host.app
        val info = app.packageManager.getPackageInfo(app.packageName, 0)
        return JSONObject()
            .put("packageName", app.packageName)
            .put("versionName", info.versionName ?: JSONObject.NULL)
            .put("versionCode", info.longVersionCode)
            .toString()
    }

    // Lengths are dp (the system gives whole dp); density is how many pixels 1 dp is, the same
    // number the runtime uses to convert view lengths. What the system reports as "undefined"
    // (*_UNDEFINED) becomes null
    private fun configurationJson(activity: Activity): String {
        val res = activity.resources
        val c = res.configuration
        val orientation: Any = when (c.orientation) {
            Configuration.ORIENTATION_PORTRAIT -> "portrait"
            Configuration.ORIENTATION_LANDSCAPE -> "landscape"
            else -> JSONObject.NULL
        }
        fun dp(value: Int, undefined: Int): Any = if (value == undefined) JSONObject.NULL else value
        val tags = c.locales.toLanguageTags()
        val locales = JSONArray()
        if (tags.isNotEmpty()) tags.split(',').forEach { locales.put(it) }
        return JSONObject()
            .put("orientation", orientation)
            .put("screenWidth", dp(c.screenWidthDp, Configuration.SCREEN_WIDTH_DP_UNDEFINED))
            .put("screenHeight", dp(c.screenHeightDp, Configuration.SCREEN_HEIGHT_DP_UNDEFINED))
            .put("smallestScreenWidth", dp(c.smallestScreenWidthDp, Configuration.SMALLEST_SCREEN_WIDTH_DP_UNDEFINED))
            .put("density", if (c.densityDpi == Configuration.DENSITY_DPI_UNDEFINED) JSONObject.NULL
                            else num(res.displayMetrics.density))
            .put("fontScale", num(c.fontScale))
            .put("isNightModeActive", c.isNightModeActive)
            .put("locales", locales)
            .put("layoutDirection", if (c.layoutDirection == View.LAYOUT_DIRECTION_RTL) "rtl" else "ltr")
            .toString()
    }

    companion object {
        // Internal event on the activity: a link was received (33-app.js turns it into openurl on
        // application)
        private const val OPEN_URL_EVENT = "@openurl"
        // Package name of the system UI: it recreates the activity after the system updates the App
        private const val SYSTEM_UI = "com.android.systemui"
        private const val OPEN_URL_CLASS = "@OpenURLNotice"

        private val lifecycleEvents = mapOf(
            Lifecycle.Event.ON_START to "start",
            Lifecycle.Event.ON_RESUME to "resume",
            Lifecycle.Event.ON_PAUSE to "pause",
            Lifecycle.Event.ON_STOP to "stop",
        )

        // Converting a Float straight to Double brings a tail like 1.149999976; convert it the way
        // it is written
        private fun num(f: Float): Double = f.toString().toDouble()

        // Constants without the TRIM_MEMORY_ prefix, first letter lowercase. Levels the system adds
        // later are mapped to the band they fall into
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
