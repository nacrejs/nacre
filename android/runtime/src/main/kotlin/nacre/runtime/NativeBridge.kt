// The layer between native objects and the engine: the identity table, plus asking each domain
// (Domain.kt) in turn "is this yours". The engine calls in here through JNI (NacreJni.cpp);
// everything is on the main thread.
//
// This knows no specific class: each group of classes is handled in its own domain, registered in
// Domains.kt. Only the few entry points the engine reserves (creating a Blob, reading a Blob,
// fetch) are here; they are core conventions, not per class.
package nacre.runtime

import android.animation.ObjectAnimator
import android.animation.TimeInterpolator
import android.animation.ValueAnimator
import android.app.Activity
import android.app.Application
import android.app.NotificationManager
import android.content.ClipboardManager
import android.content.SharedPreferences
import android.graphics.Bitmap
import android.graphics.Typeface
import android.graphics.drawable.AnimatedImageDrawable
import android.location.LocationManager
import android.text.SpannableStringBuilder
import android.widget.EditText
import android.widget.TextView
import android.net.Network
import android.net.NetworkCapabilities
import android.os.Build
import android.view.HapticFeedbackConstants
import android.view.VelocityTracker
import android.view.View
import android.view.WindowInsets
import android.view.accessibility.AccessibilityManager
import android.webkit.CookieManager
import android.webkit.WebBackForwardList
import android.webkit.WebHistoryItem
import android.webkit.WebMessagePort
import android.webkit.WebSettings
import android.webkit.WebStorage
import android.webkit.WebView
import androidx.webkit.ScriptHandler
import android.widget.Toast
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.ItemTouchHelper
import androidx.recyclerview.widget.RecyclerView
import androidx.recyclerview.widget.StaggeredGridLayoutManager
import org.json.JSONArray
import org.json.JSONObject
import java.util.Collections
import java.util.IdentityHashMap
import java.util.WeakHashMap

// Errors such as a wrong argument type: JS throws TypeError. For other exceptions (thrown by Java
// itself) JS gets an Error whose name is the exception's class name; see errorText
internal class NacreTypeError(message: String) : RuntimeException(message)

// Range errors (e.g. out-of-range numeric arguments): JS throws RangeError via errorText.
internal class NacreRangeError(message: String) : RuntimeException(message)

// The property write did not take effect, but it is not an error (an enum property got an unknown
// value): JS does not throw, logs a warning, and the value stays the same. Only meaningful for
// property writes; wrong method arguments throw NacreTypeError. For the wording see Enums.kt
internal class NacreWarning(message: String) : RuntimeException(message)

internal class NativeBridge(
    app: Application,
    // Settling async calls (fetch, reading a Blob)
    private val settle: Settle,
    // A system callback came in; it is dispatched to JS on the next turn (it does not enter JS on
    // the spot)
    private val emitter: Emitter,
    extensionFactories: List<(DomainHost) -> Domain> = emptyList(),
    private val onMemoryPressure: () -> Unit = {},
    private val onIdsForgotten: (List<Long>) -> Unit = {},
    private val invokeCallback: (Int, String) -> Unit = { _, _ -> },
    private val invokeCallbackNow: (Int, String) -> Unit = { _, _ -> },
    private val releaseCallback: (Int) -> Unit = {},
    private val biometricServiceOverride: BiometricService? = null,
) {
    // Where events go out. Implemented in NacreRuntime: posted to the next turn on the main thread,
    // then handed to the engine
    interface Emitter {
        // Events without data (click, windowinsetschange)
        fun plain(target: Any, type: String)
        // Events carrying one JSON value. eventClass is the class JS uses to build the event
        // (MessageEvent, CloseEvent...)
        fun json(target: Any, type: String, json: String, eventClass: String)
        // Events carrying one native object (a binary message received by a WebSocket is a Blob)
        fun obj(target: Any, type: String, payload: Any, eventClass: String)
        // Dispatched synchronously without data (not deferred to the next turn): the system is
        // doing something right now that JS has to follow along with, for example the activity's
        // density changed and view lengths must be reset before the next layout
        fun plainNow(target: Any, type: String)
        // Dispatched synchronously with one JSON value; returns whether a listener called
        // preventDefault(). Used when the system asks "should I" on the spot and needs an answer
        // immediately (a text field's beforeinput, the action key). Always returns false when
        // cancelable is false
        fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean): Boolean
    }

    // ---- Identity table ----
    //
    // Java objects have no fixed address, so the "pointer" handed to the engine is a number issued
    // here: the same object always has the same number, so JS always gets the same wrapper. The
    // table holds objects strongly: while the JS wrapper is alive, the native object is alive (the
    // engine retains it); when the wrapper is collected, the engine releases it, this side lets go,
    // and only then can Java collect it. Same idea as iOS's "CFRetain while the wrapper is alive"
    private val ids = IdentityHashMap<Any, Long>()
    private val objects = HashMap<Long, Any>()
    private val retains = HashMap<Long, Int>()
    private var nextId = 1L

    // Objects owned by an activity: those created with the activity among their constructor
    // arguments (view stand-ins, gesture recognizers). object id -> activity id. Released together
    // with the activity when it is destroyed, regardless of whether JS still holds them
    // (forgetActivity)
    private val ownerOf = HashMap<Long, Long>()

    // Activities that were let go, and the objects they owned. Events for them afterwards are not
    // sent: sending one would require issuing a new id, and JS would end up with an extra new
    // wrapper
    private val gone: MutableSet<Any> = Collections.newSetFromMap(WeakHashMap())

    fun intern(obj: Any): Long {
        ids[obj]?.let { return it }
        val id = nextId++
        ids[obj] = id
        objects[id] = obj
        retains[id] = 0
        return id
    }

    fun internOwned(obj: Any, ownerId: Long): Long {
        val id = intern(obj)
        if (ownerId > 0L && objects.containsKey(ownerId)) {
            ownerOf[id] = ownerId
        }
        return id
    }

    fun objectFor(id: Long): Any? = objects[id]

    fun retain(id: Long) {
        retains[id]?.let { retains[id] = it + 1 }
    }

    fun release(id: Long): Boolean {
        val count = retains[id] ?: return false
        return if (count > 1) {
            retains[id] = count - 1
            false
        } else {
            forget(id)
            true
        }
    }

    // Objects handed to the engine but not retained by it (building the wrapper failed) are cleared
    // when the main thread is idle. A normal handoff retains within the same JNI call, so by idle
    // time the count is long past 0
    fun sweep() {
        val unclaimed = retains.filterValues { it == 0 }.keys.toList()
        if (unclaimed.isEmpty()) return
        for (id in unclaimed) forget(id)
        onIdsForgotten(unclaimed)
    }

    private fun forget(id: Long) {
        retains.remove(id)
        ownerOf.remove(id)
        objects.remove(id)?.let { ids.remove(it) }
    }

    fun cancelAnimationsForActivity(activity: Activity) {
        animatorBridge.cancelForActivity(activity)
    }

    fun setViewInputSuppressed(viewId: Long, on: Boolean) {
        val view = obj(viewId) as? View ?: return
        if (on) viewEvents.beginInputSuppression(view) else viewEvents.endInputSuppression(view)
    }

    fun forgetActivity(activity: Activity) {
        cancelAnimationsForActivity(activity)
        gone.add(activity)
        val pageId = ids[activity] ?: return
        val owned = ownerOf.filterValues { it == pageId }.keys.toList()
        val removed = ArrayList<Long>(owned.size + 1)
        for (id in owned) {
            objects[id]?.let(gone::add)
            forget(id)
            removed.add(id)
        }
        forget(pageId)
        removed.add(pageId)
        onIdsForgotten(removed)
    }

    fun isGone(obj: Any): Boolean = obj in gone

    private fun obj(id: Long): Any? = objects[id]

    // ---- Domains & system services ----

    internal val appLifecycle = AppLifecycleService(app, settle, emitter, onMemoryPressure)
    internal val biometricManager = NacreBiometricManager()
    private val biometricService: BiometricService = biometricServiceOverride ?: AndroidBiometricService(app)
    private val biometricCallbackSettle = object : Settle {
        override fun json(callId: Int, json: String) = invokeCallback(callId, "[$json]")
        override fun bytes(callId: Int, data: ByteArray) {}
        override fun obj(callId: Int, value: Any) {}
        override fun reject(callId: Int, name: String, message: String) {
            val payload = JSONObject().put(
                "@error",
                JSONObject().put("name", name).put("code", "unknown").put("message", message),
            ).toString()
            invokeCallback(callId, "[$payload]")
        }
    }
    internal val biometricCoordinator = BiometricCoordinator(
        settle = biometricCallbackSettle,
        emitter = emitter,
        managerTarget = biometricManager,
        serviceProvider = { biometricService },
    )
    private val connectivityBridge = ConnectivityBridge.create(app, emitter)
    private val storageBridge = StorageBridge(app, emitter)
    private val clipboardBridge = ClipboardBridge(app, emitter)
    private val windowCaptureBridge = WindowAndCaptureBridge(app, emitter)
    private val animatorBridge = AnimatorBridge(app, emitter) { cbId, json ->
        invokeCallback(cbId, json)
    }
    private val insetsAnimRelay = WindowInsetsAnimationRelay(invokeCallbackNow, releaseCallback)
    private val frameCallbacks = FrameCallbackCoordinator.create { callbackId, nanos ->
        invokeCallback(callbackId, "[$nanos]")
    }
    private val imageServices = ImageServices(
        app = app,
        settle = settle,
        invokeCallback = { cbId, json -> invokeCallback(cbId, json) },
        releaseCallback = releaseCallback,
        bitmapLookup = { id -> obj(id) as? Bitmap },
    )
    private val listExtras = ListExtrasCoordinator(
        intern = { intern(it) },
        invokeCallbackNow = invokeCallbackNow,
        releaseCallback = releaseCallback,
    )
    private val textSpannable = TextAndSpannableServices(app, emitter)
    private val contentResolverService = ContentResolverService(app, settle)
    private val receiveContentService = ReceiveContentService(invokeCallbackNow, releaseCallback)
    private val shareService = ShareService(app, settle)
    private val nativeModulesService = NativeModulesService(app, settle, emitter)
    private val autofillService = AutofillService()
    private val notificationService = NotificationServices(app, emitter)
    private val locationService = LocationServices(app, settle, emitter)
    private val mediaService = MediaServices(app, settle)
    private val accessibilityService = AccessibilityServices(app, emitter)
    private val accessibilityDelegateService = AccessibilityDelegateServices(emitter)
    private val webViewService = WebViewServices(
        app = app,
        emitter = emitter,
        invokeCallback = { cbId, json -> invokeCallback(cbId, json) },
        releaseCallback = releaseCallback,
    )
    private val gestureCoordinator = GestureCoordinator(emitter)

    private val domainHost = DomainHost(
        app = app,
        settle = settle,
        emitter = emitter,
        onMemoryPressure = onMemoryPressure,
        appLifecycle = appLifecycle,
        biometricManager = biometricManager,
        connectivityManager = connectivityBridge.managerTarget,
        storage = storageBridge,
        clipboard = clipboardBridge,
        image = imageServices,
        contentResolver = contentResolverService,
        share = shareService,
        nativeModules = nativeModulesService,
        notifications = notificationService,
        location = locationService,
        media = mediaService,
        accessibility = accessibilityService,
        webView = webViewService,
        lookupActivity = { id -> obj(id) as? Activity },
    )
    private val domains: List<Domain> =
        registeredDomains(domainHost) + extensionFactories.map { it(domainHost) }

    fun activityLifecycleState(id: Long): String {
        val act = obj(id) as? Activity ?: throw NacreTypeError("lifecycleState: target is not an Activity")
        return appLifecycle.lifecycleState(act)
    }

    fun activityHandlesBack(id: Long): Boolean {
        val act = obj(id) as? Activity ?: throw NacreTypeError("handlesBack: target is not an Activity")
        return appLifecycle.handlesBack(act)
    }

    fun setActivityHandlesBack(id: Long, value: Boolean) {
        val act = obj(id) as? Activity ?: throw NacreTypeError("handlesBack: target is not an Activity")
        appLifecycle.setHandlesBack(act, value)
    }

    fun activityConfigurationJson(id: Long): String {
        val act = obj(id) as? Activity ?: throw NacreTypeError("configuration: target is not an Activity")
        return appLifecycle.configurationJson(act)
    }

    fun viewRequestDisallowIntercept(id: Long, disallow: Boolean) {
        val view = obj(id) as? View ?: throw NacreTypeError("requestDisallowInterceptTouchEvent: target is not a View")
        view.parent?.requestDisallowInterceptTouchEvent(disallow)
    }

    fun viewTouchIntercept(id: Long): String {
        val holder = obj(id) as? TouchInterceptable ?: return TouchInterceptMode.NONE.wireName
        return holder.touchInterceptMode.wireName
    }

    fun setViewTouchIntercept(id: Long, mode: String): String {
        val holder = obj(id) as? TouchInterceptable ?: throw NacreTypeError("touchIntercept: target does not support touchIntercept")
        val parsed = TouchInterceptMode.fromName(mode)
            ?: return "touchIntercept has no value \"$mode\"; expected one of: ${TouchInterceptMode.expected()}"
        holder.touchInterceptMode = parsed
        return ""
    }

    fun viewPerformHapticFeedback(
        id: Long,
        feedback: String,
        ignoreViewSetting: Boolean,
        ignoreGlobalSetting: Boolean,
    ): Boolean {
        val view = obj(id) as? View ?: throw NacreTypeError("performHapticFeedback: target is not a View")
        val constant = hapticConstant(feedback)
            ?: throw NacreTypeError("performHapticFeedback has no value \"$feedback\"; expected one of: ${hapticChoices()}")
        var flags = 0
        if (ignoreViewSetting) flags = flags or HapticFeedbackConstants.FLAG_IGNORE_VIEW_SETTING
        if (ignoreGlobalSetting) flags = flags or HapticFeedbackConstants.FLAG_IGNORE_GLOBAL_SETTING
        return if (flags == 0) view.performHapticFeedback(constant) else view.performHapticFeedback(constant, flags)
    }

    private fun hapticEntries(): List<Pair<String, Int>> {
        val entries = ArrayList<Pair<String, Int>>()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            entries += "noHaptics" to HapticFeedbackConstants.NO_HAPTICS
        }
        entries += listOf(
            "longPress" to HapticFeedbackConstants.LONG_PRESS,
            "virtualKey" to HapticFeedbackConstants.VIRTUAL_KEY,
            "keyboardTap" to HapticFeedbackConstants.KEYBOARD_TAP,
            "keyboardPress" to HapticFeedbackConstants.KEYBOARD_PRESS,
            "clockTick" to HapticFeedbackConstants.CLOCK_TICK,
            "contextClick" to HapticFeedbackConstants.CONTEXT_CLICK,
            "keyboardRelease" to HapticFeedbackConstants.KEYBOARD_RELEASE,
            "virtualKeyRelease" to HapticFeedbackConstants.VIRTUAL_KEY_RELEASE,
            "textHandleMove" to HapticFeedbackConstants.TEXT_HANDLE_MOVE,
            "gestureStart" to HapticFeedbackConstants.GESTURE_START,
            "gestureEnd" to HapticFeedbackConstants.GESTURE_END,
            "confirm" to HapticFeedbackConstants.CONFIRM,
            "reject" to HapticFeedbackConstants.REJECT,
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            entries += listOf(
                "toggleOn" to HapticFeedbackConstants.TOGGLE_ON,
                "toggleOff" to HapticFeedbackConstants.TOGGLE_OFF,
                "gestureThresholdActivate" to HapticFeedbackConstants.GESTURE_THRESHOLD_ACTIVATE,
                "gestureThresholdDeactivate" to HapticFeedbackConstants.GESTURE_THRESHOLD_DEACTIVATE,
                "dragStart" to HapticFeedbackConstants.DRAG_START,
                "segmentTick" to HapticFeedbackConstants.SEGMENT_TICK,
                "segmentFrequentTick" to HapticFeedbackConstants.SEGMENT_FREQUENT_TICK,
            )
        }
        return entries
    }

    private fun hapticConstant(name: String): Int? = hapticEntries().firstOrNull { it.first == name }?.second
    private fun hapticChoices(): String = hapticEntries().joinToString(" / ") { it.first }

    // "Java class -> JS class name" registered by all domains, sorted from deepest to shallowest in
    // the inheritance hierarchy: an object uses the closest one
    private class Entry(val type: Class<*>, val jsName: String, val domain: Domain, val depth: Int)
    private val entries: List<Entry> = domains.flatMap { d ->
        d.classes.map { (type, name) -> Entry(type, name, d, depthOf(type)) }
    }.sortedByDescending { it.depth }

    private fun depthOf(type: Class<*>): Int {
        var depth = 0
        var c: Class<*>? = type
        while (c != null) { depth++; c = c.superclass }
        return depth
    }

    // JS looks up the class by this name: the closest class to this object across all domains
    fun className(obj: Any): String = entries.firstOrNull { it.type.isInstance(obj) }?.jsName ?: "Object"

    // The domains to ask: those that handle this object, the closest first (the domain of a
    // subclass comes before that of its superclass, same as iOS)
    private fun domainsFor(target: Any): List<Domain> {
        val out = ArrayList<Domain>()
        for (e in entries) if (e.type.isInstance(target) && e.domain !in out) out.add(e.domain)
        return out
    }

    private fun describe(target: Any?) = target?.let(::className) ?: "object"
    private fun argList(packed: ByteArray): List<*> = Packed.decode(packed) as? List<*> ?: emptyList<Any?>()
    private fun objectsOf(ptrs: LongArray): List<Any?> = ptrs.map { if (it == 0L) null else obj(it) }

    fun classNameOf(id: Long): String = obj(id)?.let(::className) ?: ""

    // ---- Constructing objects ----

    // Returns the id; returns 0 when it cannot be created (JS throws TypeError), or the domain
    // throws NacreTypeError
    fun construct(className: String, args: ByteArray, ptrs: LongArray): Long {
        val values = argList(args)
        val objs = objectsOf(ptrs)
        for (d in domains) {
            if (className !in d.classes.values) continue
            val made = d.construct(className, values, objs) ?: return 0L
            // JS is the source of truth for view state: do not let the system pour old state
            // (scroll position and the like) back into newly created views by id after the process
            // was killed
            if (made is View) made.isSaveEnabled = false
            val id = intern(made)
            objs.firstOrNull { it is Activity }?.let { page -> ids[page]?.let { ownerOf[id] = it } }
            return id
        }
        throw NacreTypeError("Illegal constructor: $className cannot be constructed")
    }

    // ---- Properties ----

    // Returns the JSON as UTF-8 bytes (not passed back to C++ as a Java string: JNI strings are
    // "modified UTF-8")
    fun readProperty(id: Long, name: String): ByteArray {
        val target = obj(id)
        val json = target?.let { t -> domainsFor(t).firstNotNullOfOrNull { it.read(t, name) } } ?: "null"
        return json.toByteArray(Charsets.UTF_8)
    }

    // Returns an empty array when written; when the domain threw NacreWarning (value unchanged)
    // returns that message's UTF-8 bytes, which the engine treats as a warning
    fun writeProperty(id: Long, name: String, packed: ByteArray): ByteArray {
        val target = obj(id)
        val value = Packed.decode(packed)
        try {
            if (target != null && domainsFor(target).any { it.write(target, name, value) }) return ByteArray(0)
        } catch (warning: NacreWarning) {
            return (warning.message ?: "").toByteArray(Charsets.UTF_8)
        }
        throw NacreTypeError("${describe(target)} has no writable property $name")
    }

    // Class-level object property (no instance; located by class name). Returns 0 when there is
    // none
    fun readClassObjectProperty(className: String, name: String): Long {
        for (d in domains) {
            val found = d.classObject(className, name)
            if (found !== Domain.NOT_MINE) return found?.let(::intern) ?: 0L
        }
        return 0L
    }

    // ---- Methods ----

    fun callMethod(id: Long, name: String, packed: ByteArray, ptrs: LongArray): ByteArray {
        val target = obj(id)
        val args = argList(packed)
        val objs = objectsOf(ptrs)
        val json = target?.let { t -> domainsFor(t).firstNotNullOfOrNull { it.call(t, name, args, objs) } }
            ?: throw NacreTypeError("${describe(target)} has no method $name")
        return json.toByteArray(Charsets.UTF_8)
    }

    // Methods that return a native object. null returns 0
    fun callObjectMethod(id: Long, name: String, packed: ByteArray, ptrs: LongArray): Long {
        val target = obj(id)
        val args = argList(packed)
        val objs = objectsOf(ptrs)
        if (target != null) {
            for (d in domainsFor(target)) {
                val result = d.callObject(target, name, args, objs)
                if (result !== Domain.NOT_MINE) return result?.let(::intern) ?: 0L
            }
        }
        throw NacreTypeError("${describe(target)} has no method $name")
    }

    // Class methods whose return value is not a native object (the Intl group)
    fun callClassMethod(className: String, name: String, packed: ByteArray, ptrs: LongArray): ByteArray {
        if (className == "@bridge" && name == "enumNames") return enumNames().toByteArray(Charsets.UTF_8)
        val args = argList(packed)
        val objs = objectsOf(ptrs)
        val json = domains.firstNotNullOfOrNull { it.classCall(className, name, args, objs) }
            ?: throw NacreTypeError("$className has no class method $name")
        return json.toByteArray(Charsets.UTF_8)
    }

    // Class methods that return a native object (Typeface.create). null returns 0
    fun callClassObjectMethod(className: String, name: String, packed: ByteArray, ptrs: LongArray): Long {
        val args = argList(packed)
        val objs = objectsOf(ptrs)
        for (d in domains) {
            val result = d.classCallObject(className, name, args, objs)
            if (result !== Domain.NOT_MINE) return result?.let(::intern) ?: 0L
        }
        throw NacreTypeError("$className has no class method $name")
    }

    // Methods that return a Promise. The domain settles the result with settle
    fun callAsync(id: Long, name: String, packed: ByteArray, ptrs: LongArray, callId: Int) {
        val target = obj(id)
        val args = argList(packed)
        val objs = objectsOf(ptrs)
        if (target != null && domainsFor(target).any { it.callAsync(target, name, args, objs, callId) }) return
        settle.reject(callId, "TypeError", "${describe(target)} has no method $name")
    }

    // The names in every domain's enum tables: { tableName: [names...] }. JS fetches them once at
    // startup and checks misspelled names on the spot; the mapping between names and values lives
    // only on the native side
    private fun enumNames(): String {
        val out = JSONObject()
        for (d in domains) {
            for ((table, enum) in d.enums) {
                check(!out.has(table)) { "enum table \"$table\" is registered twice" }
                out.put(table, JSONArray(enum.names))
            }
        }
        return out.toString()
    }

    // ---- Events ----

    private val viewEvents = ViewEventBridge(emitter)

    // The listeners for an event type went from none to some or from some to none. If no domain
    // handles it, it is JS's own custom event and nothing is done
    fun setEventSubscription(id: Long, type: String, on: Boolean) {
        val target = obj(id) ?: return
        for (d in domainsFor(target)) if (d.subscribe(target, type, on)) return
        if (target is Application && appLifecycle.subscribeApp(type, on)) return
        if (target is Application && notificationService.subscribe(target, type, on)) return
        if (target is Application && type == "animatordurationscalechange") {
            animatorBridge.subscribeDurationScale(on)
            return
        }
        if (target is ValueAnimator && animatorBridge.subscribeAnimator(target, type, on)) return
        if (target is Activity && appLifecycle.subscribeActivity(target, type, on)) return
        if (target is Activity && windowCaptureBridge.subscribe(target, type, on)) return
        if (target is NacreBiometricManager && type == "authhelp") {
            biometricCoordinator.subscribedAuthHelp = on
            return
        }
        if (target is NacreConnectivityManager && connectivityBridge.subscribe(type, on)) return
        if (target is SharedPreferences && storageBridge.subscribe(type, on)) return
        if (target is ClipboardManager && clipboardBridge.subscribe(type, on)) return
        if (target is NotificationManager && notificationService.subscribe(target, type, on)) return
        if (target is LocationManager && locationService.subscribe(type, on)) return
        if (target is AccessibilityManager && accessibilityService.subscribe(type, on)) return
        if (target is WebView && webViewService.subscribeWebView(target, type, on)) return
        if (target is WebMessagePort && webViewService.subscribePort(target, type, on)) return
        if (target is NacreScaleGestureDetector && gestureCoordinator.subscribe(target, type, on)) return
        if (target is View && accessibilityDelegateService.subscribe(target, type, on)) return
        viewEvents.subscribe(target, type, on)
    }

    // ---- Blob and fetch (the dedicated entry points of core/builtin/parts/23-fetch.js) ----

    private val fetch = FetchService(settle)

    // new Blob(parts, { type }). parts are runs of bytes (string parts have already been encoded by
    // the built-in script). Returns the id, to which the engine binds the Blob JS is constructing
    fun createBlob(parts: Array<ByteArray>, type: ByteArray): Long =
        intern(NacreBlob.fromParts(parts, String(type, Charsets.UTF_8)))

    // Reads a Blob's contents. The bytes are already in memory, but UTF-8 decoding is CPU work, so
    // it is done in the background
    fun readObjectAsync(id: Long, kind: String, callId: Int) {
        val blob = obj(id) as? NacreBlob
        if (blob == null) {
            settle.reject(callId, "TypeError", "not a Blob")
            return
        }
        readWork.execute {
            // On a background thread: running out of memory crashes the whole process if nobody
            // catches it; when caught, reject
            try {
                if (kind == "text") settle.json(callId, JSONObject.quote(NacreBlob.decodeUtf8(blob.data)))
                else settle.bytes(callId, blob.data.copyOf())
            } catch (e: OutOfMemoryError) {
                settle.reject(callId, "RangeError", outOfMemoryText(e))
            }
        }
    }

    private val readWork = java.util.concurrent.Executors.newSingleThreadExecutor { r ->
        Thread(r, "nacre.blob.read").apply { isDaemon = true }
    }

    fun fetchStart(url: ByteArray, optionsJson: ByteArray, bodyId: Long, callId: Int): Int {
        val body = if (bodyId == 0L) null else obj(bodyId)
        if (body != null && body !is NacreBlob) {
            settle.reject(callId, "TypeError", "fetch body must be a Blob")
            return 0
        }
        return fetch.start(String(url, Charsets.UTF_8), String(optionsJson, Charsets.UTF_8),
                           body as NacreBlob?, callId)
    }

    fun fetchReadBody(requestId: Int, kind: String, callId: Int) = fetch.readBody(requestId, kind, callId)
    fun fetchCancel(requestId: Int) = fetch.cancel(requestId)
    fun fetchRelease(requestId: Int) = fetch.release(requestId)

    fun biometricCall(name: String, argsJson: ByteArray): ByteArray {
        val arr = JSONArray(String(argsJson, Charsets.UTF_8))
        val args = List(arr.length()) { i ->
            val v = arr.opt(i)
            if (v === JSONObject.NULL) null else v
        }
        val res = biometricCoordinator.call(name, args)
            ?: throw NacreTypeError("BiometricManager has no method $name")
        return res.toByteArray(Charsets.UTF_8)
    }

    fun biometricStart(activityId: Long, optionsJson: ByteArray, callbackId: Int): Int {
        val obj = JSONObject(String(optionsJson, Charsets.UTF_8))
        val opts = HashMap<String, Any?>()
        val keys = obj.keys()
        while (keys.hasNext()) {
            val k = keys.next()
            val v = obj.opt(k)
            opts[k] = when {
                v === JSONObject.NULL -> null
                v is JSONArray -> List(v.length()) { idx -> v.opt(idx) }
                else -> v
            }
        }
        val hostActivity = if (activityId != 0L) {
            obj(activityId) as? Activity
                ?: throw NacreTypeError("authenticate: activity must be an Activity")
        } else {
            appLifecycle.foregroundActivity()
        }
        val token = biometricCoordinator.allocateToken()
        biometricCoordinator.authenticateWithHost(hostActivity, opts, token, callbackId)
        return token
    }

    // crypto.subtle: one operation in the background, settled on the main thread
    private val subtleCrypto = SubtleCryptoOps(settle)
    fun cryptoOp(op: String, hash: String, iterations: Int, length: Int, inputs: Array<ByteArray>,
                 callId: Int) = subtleCrypto.run(op, hash, iterations, length, inputs, callId)

    fun connectivityActiveNetwork(): Network? =
        (connectivityBridge.managerTarget as NacreConnectivityManager).system?.activeNetwork

    fun connectivityIsMetered(): Boolean =
        (connectivityBridge.managerTarget as NacreConnectivityManager).system?.isActiveNetworkMetered ?: false

    fun connectivityNetworkCapabilities(networkId: Long): NetworkCapabilities? {
        val network = obj(networkId) as? Network ?: return null
        return (connectivityBridge.managerTarget as NacreConnectivityManager).system?.getNetworkCapabilities(network)
    }

    fun postFrameCallback(callbackId: Int): Int = frameCallbacks.post(callbackId)

    fun removeFrameCallback(token: Int) = frameCallbacks.remove(token)

    private var pendingRecyclerViewType: Int = 0
    private var pendingRecyclerItemId: Long = RecyclerView.NO_ID

    fun createRecyclerAdapter(
        createCbId: Int,
        bindCbId: Int,
        recycleCbId: Int,
        viewTypeCbId: Int,
        itemIdCbId: Int,
        hasStableIds: Boolean,
        itemCount: Int,
    ): NacreRecyclerAdapter {
        lateinit var adapter: NacreRecyclerAdapter
        adapter = NacreRecyclerAdapter(
            onCreateRequest = { slotId, viewType -> invokeCallbackNow(createCbId, "[$slotId,$viewType]") },
            onBindRequest = { viewKey, position -> invokeCallbackNow(bindCbId, "[$viewKey,$position]") },
            onRecycleRequest = if (recycleCbId > 0) {
                { viewKey -> invokeCallbackNow(recycleCbId, "[$viewKey]") }
            } else null,
            onViewTypeRequest = if (viewTypeCbId > 0) {
                { position ->
                    pendingRecyclerViewType = 0
                    invokeCallbackNow(viewTypeCbId, "[$position]")
                    pendingRecyclerViewType
                }
            } else null,
            onItemIdRequest = if (itemIdCbId > 0) {
                { position ->
                    pendingRecyclerItemId = RecyclerView.NO_ID
                    invokeCallbackNow(itemIdCbId, "[$position]")
                    pendingRecyclerItemId
                }
            } else null,
            onDispose = {
                releaseCallback(createCbId)
                releaseCallback(bindCbId)
                if (recycleCbId > 0) releaseCallback(recycleCbId)
                if (viewTypeCbId > 0) releaseCallback(viewTypeCbId)
                if (itemIdCbId > 0) releaseCallback(itemIdCbId)
            },
        )
        adapter.setHasStableIds(hasStableIds)
        adapter.updateItemCount(itemCount)
        return adapter
    }

    fun recyclerDeliverCreatedView(adapterId: Long, slotId: Int, viewId: Long, viewKey: Int) {
        val adapter = obj(adapterId) as? NacreRecyclerAdapter
            ?: throw NacreTypeError("RecyclerAdapter: invalid adapter")
        val view = obj(viewId) as? View
            ?: throw NacreTypeError("RecyclerAdapter.onCreateView must return a View")
        adapter.deliverCreatedView(slotId, view, viewKey)
    }

    fun recyclerSetPendingViewType(viewType: Int) {
        pendingRecyclerViewType = viewType
    }

    fun recyclerSetPendingItemId(itemId: Long) {
        pendingRecyclerItemId = itemId
    }

    fun recyclerHasStableIds(adapterId: Long): Boolean =
        (obj(adapterId) as? NacreRecyclerAdapter)?.hasStableIds() ?: false

    fun recyclerSetHasStableIds(adapterId: Long, has: Boolean) {
        val adapter = obj(adapterId) as? NacreRecyclerAdapter
            ?: throw NacreTypeError("RecyclerAdapter: invalid adapter")
        adapter.setHasStableIds(has)
    }

    fun recyclerGetItemId(adapterId: Long, position: Int): Long =
        (obj(adapterId) as? NacreRecyclerAdapter)?.getItemId(position) ?: RecyclerView.NO_ID

    fun recyclerItemCount(adapterId: Long): Int =
        (obj(adapterId) as? NacreRecyclerAdapter)?.itemCount ?: 0

    fun recyclerUpdateItemCount(adapterId: Long, count: Int) {
        val adapter = obj(adapterId) as? NacreRecyclerAdapter
            ?: throw NacreTypeError("RecyclerAdapter: invalid adapter")
        adapter.updateItemCount(count)
    }

    fun recyclerNotify(adapterId: Long, op: String, arg0: Int, arg1: Int) {
        val adapter = obj(adapterId) as? NacreRecyclerAdapter
            ?: throw NacreTypeError("RecyclerAdapter: invalid adapter")
        when (op) {
            "dataSetChanged" -> adapter.notifyDataSetChanged()
            "itemChanged" -> adapter.notifyItemChanged(arg0)
            "itemInserted" -> adapter.notifyItemInserted(arg0)
            "itemRemoved" -> adapter.notifyItemRemoved(arg0)
            "itemMoved" -> adapter.notifyItemMoved(arg0, arg1)
            "itemRangeChanged" -> adapter.notifyItemRangeChanged(arg0, arg1)
            "itemRangeInserted" -> adapter.notifyItemRangeInserted(arg0, arg1)
            "itemRangeRemoved" -> adapter.notifyItemRangeRemoved(arg0, arg1)
            "dispose" -> adapter.dispose()
        }
    }

    fun storageGet(key: String): String? = storageBridge.get(key)
    fun storageSet(key: String, json: String) = storageBridge.set(key, json)
    fun storageRemove(key: String) = storageBridge.remove(key)
    fun storageHas(key: String): Boolean = storageBridge.has(key)
    fun storageKeysJson(): String = storageBridge.keysJson()
    fun storageClear() = storageBridge.clear()

    fun clipboardPrimaryClipJson(): String? = clipboardBridge.primaryClipJson()
    fun clipboardPrimaryClipDescriptionJson(): String? = clipboardBridge.primaryClipDescriptionJson()
    fun clipboardSetPrimaryClipJson(json: String?) = clipboardBridge.setPrimaryClipJson(json)

    fun createToast(text: String, durationName: String): Toast =
        ToastCoordinator.createToast(domainHost.app, text, durationName, emitter)

    fun setToastDuration(toastId: Long, durationName: String) {
        val toast = obj(toastId) as? Toast ?: throw NacreTypeError("duration: target is not a Toast")
        toast.duration = ToastCoordinator.durationValue(durationName)
    }

    fun checkSelfPermission(permission: String): String =
        PermissionsCoordinator.checkResult(domainHost.app.checkSelfPermission(permission))

    fun requestPermissionsCallback(activityId: Long, names: Array<String>, callbackId: Int) {
        val activity = obj(activityId) as? androidx.activity.ComponentActivity
            ?: throw NacreTypeError("requestPermissions: the activity has been destroyed")
        PermissionsCoordinator.requestPermissions(activity, names.toList(), callbackId, biometricCallbackSettle)
    }

    fun windowCanDetectScreenCapture(): Boolean = windowCaptureBridge.canDetectScreenCapture()

    fun windowRequestedOrientation(activityId: Long): String {
        val activity = obj(activityId) as? Activity ?: return "unspecified"
        return windowCaptureBridge.requestedOrientation(activity)
    }

    fun windowSetRequestedOrientation(activityId: Long, name: String): String {
        val activity = obj(activityId) as? Activity ?: return ""
        return windowCaptureBridge.setRequestedOrientation(activity, name)
    }

    fun windowIsSecure(activityId: Long): Boolean {
        val activity = obj(activityId) as? Activity ?: return false
        return windowCaptureBridge.isSecure(activity)
    }

    fun windowSetSecure(activityId: Long, secure: Boolean) {
        val activity = obj(activityId) as? Activity ?: return
        windowCaptureBridge.setSecure(activity, secure)
    }

    fun windowScreenBrightness(activityId: Long): Double {
        val activity = obj(activityId) as? Activity ?: return -1.0
        return windowCaptureBridge.screenBrightness(activity)
    }

    fun windowSetScreenBrightness(activityId: Long, value: Double) {
        val activity = obj(activityId) as? Activity ?: return
        windowCaptureBridge.setScreenBrightness(activity, value)
    }

    fun windowVolumeControlStream(activityId: Long): String {
        val activity = obj(activityId) as? Activity ?: return ""
        return windowCaptureBridge.volumeControlStream(activity)
    }

    fun windowSetVolumeControlStream(activityId: Long, name: String?): String {
        val activity = obj(activityId) as? Activity ?: return ""
        return windowCaptureBridge.setVolumeControlStream(activity, name)
    }

    fun windowRecentsScreenshotEnabled(activityId: Long): Boolean {
        val activity = obj(activityId) as? Activity ?: return true
        return windowCaptureBridge.recentsScreenshotEnabled(activity)
    }

    fun windowSetRecentsScreenshotEnabled(activityId: Long, enabled: Boolean) {
        val activity = obj(activityId) as? Activity ?: return
        windowCaptureBridge.setRecentsScreenshotEnabled(activity, enabled)
    }

    fun createValueAnimator(): ValueAnimator =
        animatorBridge.installAnimator(ValueAnimator())

    fun createObjectAnimator(): ObjectAnimator =
        animatorBridge.installAnimator(ObjectAnimator()) as ObjectAnimator

    fun animatorSetFloatValues(animatorId: Long, values: FloatArray) {
        val a = obj(animatorId) as? ValueAnimator ?: return
        animatorBridge.setFloatValues(a, values)
    }

    fun animatorSetArgbValues(animatorId: Long, colors: IntArray) {
        val a = obj(animatorId) as? ValueAnimator ?: return
        animatorBridge.setArgbValues(a, colors)
    }

    fun animatorAnimatedValueJson(animatorId: Long): String {
        val a = obj(animatorId) as? ValueAnimator ?: return "null"
        return animatorBridge.animatedValueJson(a)
    }

    fun objectAnimatorConfigure(animatorId: Long, viewId: Long, prop: String, values: FloatArray) {
        val oa = obj(animatorId) as? ObjectAnimator ?: return
        val v = obj(viewId) as? View ?: throw NacreTypeError("ObjectAnimator: target must be a View")
        animatorBridge.configureObjectAnimator(oa, v, prop, values)
    }

    fun objectAnimatorRelease(animatorId: Long) {
        val oa = obj(animatorId) as? ObjectAnimator ?: return
        animatorBridge.releaseObjectAnimator(oa)
    }

    fun animatorDurationScale(): Double =
        animatorBridge.durationScale().toString().toDouble()

    fun viewStartAnimation(
        viewId: Long,
        animId: Int,
        props: Array<String>,
        values: FloatArray,
        duration: Long,
        delay: Long,
        interpId: Long,
        callbackId: Int,
    ) {
        val v = obj(viewId) as? View ?: throw NacreTypeError("animate: invalid view")
        val interp = if (interpId == 0L) null else obj(interpId) as? TimeInterpolator
        animatorBridge.startViewAnimation(v, animId, props, values, duration, delay, interp, callbackId)
    }

    fun viewCancelAnimation(animId: Int) = animatorBridge.cancelViewAnimation(animId)

    fun activitySoftInputAdjust(activityId: Long): String {
        val act = obj(activityId) as? Activity ?: return "unspecified"
        return insetsAnimRelay.softInputAdjust(act)
    }

    fun activitySetSoftInputAdjust(activityId: Long, name: String): String {
        val act = obj(activityId) as? Activity ?: return ""
        return insetsAnimRelay.setSoftInputAdjust(act, name)
    }

    fun activityConsumeProgressInsets(activityId: Long): WindowInsets? {
        val act = obj(activityId) as? Activity ?: return null
        return insetsAnimRelay.consumeProgressInsets(act)
    }

    fun activitySetInsetsAnimCallback(activityId: Long, callbackId: Int) {
        val act = obj(activityId) as? Activity ?: return
        insetsAnimRelay.setRelayCallback(act, callbackId)
    }

    fun animatedSubscribe(id: Long, type: String, on: Boolean, callbackId: Int) {
        val drawable = obj(id) as? AnimatedImageDrawable ?: return
        imageServices.subscribeAnimated(drawable, type, on, callbackId)
    }

    fun listSetPendingSpanSize(size: Int) = listExtras.setPendingSpanSize(size)

    fun listConsumeCallbackView(slot: Int): View? = listExtras.consumeCallbackView(slot)

    fun listSetPendingOffsets(left: Int, top: Int, right: Int, bottom: Int) =
        listExtras.setPendingOffsets(left, top, right, bottom)

    fun listSetPendingMovementFlags(dragDirs: Int, swipeDirs: Int) =
        listExtras.setPendingMovementFlags(dragDirs, swipeDirs)

    fun listSetPendingMoveResult(moved: Boolean) =
        listExtras.setPendingMoveResult(moved)

    fun gridSetSpanSizeLookup(glmId: Long, cbId: Int) {
        val glm = obj(glmId) as? GridLayoutManager
            ?: throw NacreTypeError("setSpanSizeLookup: target is not a GridLayoutManager")
        listExtras.setSpanSizeLookup(glm, cbId)
    }

    fun createItemDecoration(left: Int, top: Int, right: Int, bottom: Int, cbId: Int): NacreRecyclerItemDecoration =
        listExtras.createItemDecoration(left, top, right, bottom, cbId)

    fun itemDecorationSetOffsets(decoId: Long, left: Int, top: Int, right: Int, bottom: Int) {
        val deco = obj(decoId) as? NacreRecyclerItemDecoration
            ?: throw NacreTypeError("setOffsets: target is not a RecyclerItemDecoration")
        deco.setStaticOffsets(left, top, right, bottom)
    }

    fun itemDecorationDispose(decoId: Long) {
        val deco = obj(decoId) as? NacreRecyclerItemDecoration ?: return
        deco.dispose()
    }

    fun createItemTouchHelper(
        staticDragDirs: Int,
        staticSwipeDirs: Int,
        longPressDrag: Boolean,
        itemViewSwipe: Boolean,
        movementCbId: Int,
        moveCbId: Int,
        swipeCbId: Int,
        selectedCbId: Int,
        clearCbId: Int,
    ): ItemTouchHelper = listExtras.createItemTouchHelper(
        staticDragDirs = staticDragDirs,
        staticSwipeDirs = staticSwipeDirs,
        longPressDrag = longPressDrag,
        itemViewSwipe = itemViewSwipe,
        movementCbId = movementCbId,
        moveCbId = moveCbId,
        swipeCbId = swipeCbId,
        selectedCbId = selectedCbId,
        clearCbId = clearCbId,
    )

    fun itemTouchHelperAttach(helperId: Long, rvId: Long) {
        val helper = obj(helperId) as? ItemTouchHelper
            ?: throw NacreTypeError("attachToRecyclerView: invalid ItemTouchHelper")
        val rv = if (rvId == 0L) null else obj(rvId) as? RecyclerView
            ?: throw NacreTypeError("attachToRecyclerView: expected null or a RecyclerView")
        listExtras.attachItemTouchHelper(helper, rv)
    }

    fun itemTouchHelperStart(helperId: Long, viewId: Long, drag: Boolean) {
        val helper = obj(helperId) as? ItemTouchHelper
            ?: throw NacreTypeError("ItemTouchHelper: invalid instance")
        val view = obj(viewId) as? View
            ?: throw NacreTypeError("ItemTouchHelper: expected a View")
        listExtras.startDragOrSwipe(helper, view, drag)
    }

    fun itemTouchHelperDispose(helperId: Long) {
        val helper = obj(helperId) as? ItemTouchHelper ?: return
        listExtras.disposeItemTouchHelper(helper)
    }

    fun recyclerAddDecoration(rvId: Long, decoId: Long, index: Int) {
        val rv = obj(rvId) as? RecyclerView
            ?: throw NacreTypeError("addItemDecoration: target is not a RecyclerView")
        val deco = obj(decoId) as? RecyclerView.ItemDecoration
            ?: throw NacreTypeError("addItemDecoration: expected a RecyclerItemDecoration")
        if (index != -1) {
            ListExtrasBridge.validateDecorationIndex(index, rv.itemDecorationCount, allowEnd = true)
            rv.addItemDecoration(deco, index)
        } else {
            rv.addItemDecoration(deco)
        }
    }

    fun recyclerRemoveDecorationAt(rvId: Long, index: Int) {
        val rv = obj(rvId) as? RecyclerView
            ?: throw NacreTypeError("removeItemDecorationAt: target is not a RecyclerView")
        ListExtrasBridge.validateDecorationIndex(index, rv.itemDecorationCount, allowEnd = false)
        rv.removeItemDecorationAt(index)
    }

    fun recyclerGetDecorationAt(rvId: Long, index: Int): RecyclerView.ItemDecoration {
        val rv = obj(rvId) as? RecyclerView
            ?: throw NacreTypeError("getItemDecorationAt: target is not a RecyclerView")
        ListExtrasBridge.validateDecorationIndex(index, rv.itemDecorationCount, allowEnd = false)
        return rv.getItemDecorationAt(index)
    }

    fun recyclerFindViewByAdapterPosition(rvId: Long, position: Int): View? {
        val rv = obj(rvId) as? RecyclerView ?: return null
        return rv.findViewHolderForAdapterPosition(position)?.itemView
    }

    fun staggeredLayoutPositions(sglmId: Long, op: String): IntArray {
        val sglm = obj(sglmId) as? StaggeredGridLayoutManager ?: return IntArray(0)
        return when (op) {
            "firstVisible" -> sglm.findFirstVisibleItemPositions(null)
            "firstCompletelyVisible" -> sglm.findFirstCompletelyVisibleItemPositions(null)
            "lastVisible" -> sglm.findLastVisibleItemPositions(null)
            "lastCompletelyVisible" -> sglm.findLastCompletelyVisibleItemPositions(null)
            else -> IntArray(0)
        }
    }

    fun typefaceCreate(
        familyStr: String?,
        familyId: Long,
        weight: Int,
        italic: Boolean,
        hasWeight: Boolean,
        hasItalic: Boolean,
    ): Typeface {
        val familyObj = if (familyId == 0L) null else obj(familyId) as? Typeface
            ?: throw NacreTypeError("Typeface.create: family must be a Typeface, string, or null")
        return textSpannable.createTypeface(familyStr, familyObj, weight, italic, hasWeight, hasItalic)
    }

    fun typefaceFromAsset(path: String): Typeface = textSpannable.typefaceFromAsset(path)

    fun typefaceFromFile(path: String): Typeface = textSpannable.typefaceFromFile(path)

    fun clickableSpanCreate(hasColor: Boolean, color: Int, isUnderlineText: Boolean): NacreClickableSpan =
        textSpannable.createClickableSpan(if (hasColor) color else null, isUnderlineText)

    fun viewGetTextAlignment(id: Long): String {
        val v = obj(id) as? View ?: return "inherit"
        return TextExtrasBridge.textAlignmentName(v.textAlignment)
    }

    fun viewSetTextAlignment(id: Long, name: String) {
        val v = obj(id) as? View ?: throw NacreTypeError("textAlignment: target is not a View")
        v.textAlignment = TextExtrasBridge.textAlignmentCode(name)
    }

    fun editTextReadMaxLength(id: Long): Int {
        val et = obj(id) as? EditText ?: return -1
        return textSpannable.readMaxLength(et)
    }

    fun editTextWriteMaxLength(id: Long, hasValue: Boolean, value: Int) {
        val et = obj(id) as? EditText ?: throw NacreTypeError("maxLength: target is not an EditText")
        textSpannable.writeMaxLength(et, if (hasValue) value else null)
    }

    fun textViewSetSpannableText(tvId: Long, ssbId: Long) {
        val tv = obj(tvId) as? TextView ?: throw NacreTypeError("setSpannableText: target is not a TextView")
        val ssb = obj(ssbId) as? SpannableStringBuilder
            ?: throw NacreTypeError("setSpannableText: expected a SpannableStringBuilder")
        textSpannable.setSpannableText(tv, ssb)
    }

    fun editTextGetSelectionJson(id: Long): String {
        val et = obj(id) as? EditText ?: return """{"start":0,"end":0}"""
        return textSpannable.getSelectionJson(et)
    }

    fun editTextSetSelection(id: Long, start: Int, end: Int) {
        val et = obj(id) as? EditText ?: throw NacreTypeError("selection: target is not an EditText")
        textSpannable.setSelection(et, start, end)
    }

    fun textViewGetTextLocalesJson(id: Long): String {
        val tv = obj(id) as? TextView ?: return "null"
        return textSpannable.getTextLocalesJson(tv)
    }

    fun textViewSetTextLocalesJson(id: Long, json: String) {
        val tv = obj(id) as? TextView ?: throw NacreTypeError("textLocales: target is not a TextView")
        textSpannable.setTextLocales(tv, json)
    }

    fun editTextGetImeHintLocalesJson(id: Long): String {
        val et = obj(id) as? EditText ?: return "null"
        return textSpannable.getImeHintLocalesJson(et)
    }

    fun editTextSetImeHintLocalesJson(id: Long, json: String) {
        val et = obj(id) as? EditText ?: throw NacreTypeError("imeHintLocales: target is not an EditText")
        textSpannable.setImeHintLocales(et, json)
    }

    fun textViewGetAutoSizeJson(id: Long): String {
        val tv = obj(id) as? TextView ?: return "null"
        return textSpannable.getAutoSize(tv)
    }

    fun textViewSetAutoSizeJson(id: Long, json: String) {
        val tv = obj(id) as? TextView ?: throw NacreTypeError("autoSize: target is not a TextView")
        textSpannable.setAutoSize(tv, json)
    }

    fun textViewSetLinkTextColor(id: Long, color: Int) {
        val tv = obj(id) as? TextView ?: throw NacreTypeError("linkTextColor: target is not a TextView")
        textSpannable.setLinkTextColor(tv, color)
    }

    fun textViewGetSelectAllOnFocus(id: Long): Boolean {
        val tv = obj(id) as? TextView ?: return false
        return textSpannable.getSelectAllOnFocus(tv)
    }

    fun textViewSetSelectAllOnFocus(id: Long, enabled: Boolean) {
        val tv = obj(id) as? TextView ?: throw NacreTypeError("selectAllOnFocus: target is not a TextView")
        textSpannable.setSelectAllOnFocus(tv, enabled)
    }

    fun textViewGetEnum(id: Long, prop: String): String {
        val tv = obj(id) as? TextView ?: return "none"
        return textSpannable.getTextViewEnum(tv, prop)
    }

    fun textViewSetEnum(id: Long, prop: String, name: String) {
        val tv = obj(id) as? TextView ?: throw NacreTypeError("$prop: target is not a TextView")
        textSpannable.setTextViewEnum(tv, prop, name)
    }

    private fun requireSsb(ssbId: Long, method: String): SpannableStringBuilder =
        obj(ssbId) as? SpannableStringBuilder
            ?: throw NacreTypeError("$method: target is not a SpannableStringBuilder")

    private fun requireSsbAndSpan(ssbId: Long, spanId: Long, method: String): Pair<SpannableStringBuilder, Any> {
        val ssb = requireSsb(ssbId, method)
        val span = obj(spanId) ?: throw NacreTypeError("$method: invalid TextSpan")
        return ssb to span
    }

    fun spannableAppend(ssbId: Long, text: String, spanIds: LongArray, flagName: String) {
        val ssb = requireSsb(ssbId, "append")
        val spans = Array(spanIds.size) { i ->
            obj(spanIds[i]) ?: throw NacreTypeError("append: invalid TextSpan")
        }
        textSpannable.spannableAppend(ssb, text, spans, flagName)
    }

    fun spannableInsert(ssbId: Long, where: Int, text: String) {
        textSpannable.spannableInsert(requireSsb(ssbId, "insert"), where, text)
    }

    fun spannableDelete(ssbId: Long, start: Int, end: Int) {
        textSpannable.spannableDelete(requireSsb(ssbId, "delete"), start, end)
    }

    fun spannableReplace(ssbId: Long, start: Int, end: Int, text: String) {
        textSpannable.spannableReplace(requireSsb(ssbId, "replace"), start, end, text)
    }

    fun spannableSetSpan(ssbId: Long, spanId: Long, start: Int, end: Int, flagName: String) {
        val (ssb, span) = requireSsbAndSpan(ssbId, spanId, "setSpan")
        textSpannable.spannableSetSpan(ssb, span, start, end, flagName)
    }

    fun spannableRemoveSpan(ssbId: Long, spanId: Long) {
        val (ssb, span) = requireSsbAndSpan(ssbId, spanId, "removeSpan")
        textSpannable.spannableRemoveSpan(ssb, span)
    }

    fun spannableSpanBoundary(ssbId: Long, spanId: Long, end: Boolean): Int {
        val (ssb, span) = requireSsbAndSpan(ssbId, spanId, if (end) "getSpanEnd" else "getSpanStart")
        return textSpannable.spannableSpanBoundary(ssb, span, end)
    }

    fun spannableGetSpans(ssbId: Long, start: Int, end: Int): Array<Any> =
        textSpannable.spannableGetSpans(requireSsb(ssbId, "getSpans"), start, end)

    fun spannableGetSpanFlags(ssbId: Long, spanId: Long): String? {
        val (ssb, span) = requireSsbAndSpan(ssbId, spanId, "getSpanFlags")
        return textSpannable.spannableGetSpanFlags(ssb, span)
    }

    fun contentResolverGetType(uri: String): String? = contentResolverService.getType(uri)

    fun viewReceiveContentMimeTypesJson(viewId: Long): String {
        val v = obj(viewId) as? View ?: return "[]"
        return receiveContentService.getMimeTypesJson(v)
    }

    fun viewSetReceiveContentMimeTypes(viewId: Long, types: Array<String>, cbId: Int): String {
        val v = obj(viewId) as? View
            ?: throw NacreTypeError("receiveContentMimeTypes: target is not a View")
        return receiveContentService.setMimeTypes(v, types.toList(), cbId)
    }

    fun viewAnswerReceiveContent(viewId: Long, kind: String, clipJson: String?) {
        val v = obj(viewId) as? View ?: return
        receiveContentService.answerRemaining(v, kind, clipJson)
    }

    fun viewPerformReceiveContentJson(
        viewId: Long,
        clipJson: String,
        sourceName: String,
        isPlainText: Boolean,
        linkUri: String?,
    ): String {
        val v = obj(viewId) as? View
            ?: throw NacreTypeError("performReceiveContent: target is not a View")
        return receiveContentService.perform(v, clipJson, sourceName, isPlainText, linkUri)
    }

    fun activityCanShare(actId: Long, optionsJson: String): Boolean {
        val act = obj(actId) as? Activity ?: return false
        return shareService.canShare(act, optionsJson)
    }

    fun activityInspectShareJson(optionsJson: String): String =
        shareService.inspectJson(optionsJson)

    fun viewGetAutofillHintsJson(viewId: Long): String {
        val v = obj(viewId) as? View ?: return "[]"
        val hints = v.autofillHints ?: return "[]"
        val arr = JSONArray()
        for (h in hints) arr.put(h)
        return arr.toString()
    }

    fun viewSetAutofillHints(viewId: Long, hints: Array<String>) {
        val v = obj(viewId) as? View ?: throw NacreTypeError("autofillHints: target is not a View")
        val validated = AutofillBridge.validateHints(hints.toList())
        if (validated.isEmpty()) v.setAutofillHints(null) else v.setAutofillHints(*validated)
    }

    fun viewGetImportantForAutofill(viewId: Long): String {
        val v = obj(viewId) as? View ?: return "auto"
        return AutofillBridge.importantForAutofillName(v.importantForAutofill)
    }

    fun viewSetImportantForAutofill(viewId: Long, name: String): String {
        val v = obj(viewId) as? View ?: throw NacreTypeError("importantForAutofill: target is not a View")
        return try {
            v.importantForAutofill = AutofillBridge.importantForAutofillCode(name)
            ""
        } catch (e: NacreTypeError) {
            e.message ?: "invalid importantForAutofill"
        }
    }

    fun activityAutofillManager(actId: Long): NacreAutofillManager {
        val act = obj(actId) as? Activity ?: throw NacreTypeError("autofillManager: target is not an Activity")
        return autofillService.managerFor(act)
    }

    fun autofillReadFlag(mgrId: Long, prop: String): Boolean {
        val mgr = obj(mgrId) as? NacreAutofillManager ?: return false
        return autofillService.readFlag(mgr, prop)
    }

    fun autofillCommit(mgrId: Long) {
        val mgr = obj(mgrId) as? NacreAutofillManager ?: return
        autofillService.commit(mgr)
    }

    fun autofillCancel(mgrId: Long) {
        val mgr = obj(mgrId) as? NacreAutofillManager ?: return
        autofillService.cancel(mgr)
    }

    fun autofillRequestAutofill(mgrId: Long, viewId: Long) {
        val mgr = obj(mgrId) as? NacreAutofillManager ?: return
        val v = obj(viewId) as? View ?: throw NacreTypeError("requestAutofill: parameter 1 is not of type 'View'")
        autofillService.requestAutofill(mgr, v)
    }

    fun notificationAreEnabled(): Boolean = notificationService.areNotificationsEnabled()

    fun notificationChannelsJson(): String = notificationService.notificationChannelsJson()

    fun notificationGetChannelJson(id: String): String = notificationService.getNotificationChannelJson(id)

    fun notificationCreateChannel(specJson: String) = notificationService.createNotificationChannel(specJson)

    fun notificationDeleteChannel(id: String) = notificationService.deleteNotificationChannel(id)

    fun notificationActiveNotificationsJson(): String = notificationService.activeNotificationsJson()

    fun notificationNotifyJson(id: Int, tag: String?, specJson: String, bitmapIds: LongArray): String {
        val bitmaps = Array(bitmapIds.size) { i -> obj(bitmapIds[i]) as? Bitmap }
        return notificationService.notifyJson(id, tag, specJson, bitmaps)
    }

    fun notificationCancel(id: Int, tag: String?) = notificationService.cancel(id, tag)

    fun notificationCancelAll() = notificationService.cancelAll()

    fun locationMonotonicNowMs(): Double = locationService.monotonicNowMs()

    fun locationIsEnabled(): Boolean = locationService.manager.isLocationEnabled

    fun locationProvidersJson(enabledOnly: Boolean): String = locationService.providersJson(enabledOnly)

    fun locationHasProvider(provider: String): Boolean {
        if (Build.VERSION.SDK_INT < 31) return false
        return locationService.manager.hasProvider(provider)
    }

    fun locationIsProviderEnabled(provider: String): Boolean {
        if (provider.isEmpty()) throw NacreTypeError("isProviderEnabled: the provider name is empty")
        if (provider !in locationService.manager.allProviders) {
            throw NacreTypeError("isProviderEnabled: there is no provider named \"$provider\"")
        }
        return locationService.manager.isProviderEnabled(provider)
    }

    fun locationLastKnownJson(provider: String): String = locationService.getLastKnownLocationJson(provider)

    fun locationRequestUpdatesJson(provider: String, requestJson: String): String =
        locationService.requestLocationUpdatesJson(provider, requestJson)

    fun locationRemoveUpdates(provider: String) = locationService.removeUpdates(provider)

    fun locationCancelCurrent(token: Int) = locationService.cancelCurrentLocation(token)

    fun mediaConstantsJson(): String = mediaService.mediaConstantsJson()

    fun mediaGetContentUri(collection: String, volumeName: String): String =
        mediaService.getContentUri(collection, volumeName)

    fun mediaPickImagesMaxLimit(): Int = mediaService.pickImagesMaxLimit()

    fun mediaPersistedUriPermissionsJson(): String = mediaService.persistedUriPermissionsJson()

    fun mediaTakeOrReleasePersistablePermissionJson(
        take: Boolean,
        uri: String,
        read: Boolean,
        write: Boolean,
    ): String = mediaService.takeOrReleasePersistablePermissionJson(take, uri, read, write)

    fun accessibilityIsEnabled(): Boolean = accessibilityService.isEnabled()

    fun accessibilityIsTouchExplorationEnabled(): Boolean = accessibilityService.isTouchExplorationEnabled()

    fun accessibilityFocusColor(): Int = accessibilityService.focusColor()

    fun accessibilityFocusStrokeWidth(): Int = accessibilityService.focusStrokeWidth()

    fun accessibilityIsAudioDescriptionRequested(): Boolean = accessibilityService.isAudioDescriptionRequested()

    fun accessibilityIsHighContrastTextEnabled(): Boolean = accessibilityService.isHighContrastTextEnabled()

    fun accessibilityRecommendedTimeout(originalTimeout: Int, flags: Array<String>): Int =
        accessibilityService.getRecommendedTimeoutMillis(originalTimeout, flags.toList())

    fun accessibilityInterrupt() = accessibilityService.interrupt()

    fun accessibilityHasSortDirection(): Boolean = accessibilityDelegateService.hasSortDirection()

    private fun requireView(viewId: Long, what: String): View =
        obj(viewId) as? View ?: throw NacreTypeError("$what: target is not a View")

    fun viewGetContentDescription(viewId: Long): String? =
        accessibilityDelegateService.getContentDescription(requireView(viewId, "contentDescription"))

    fun viewSetContentDescription(viewId: Long, text: String?) =
        accessibilityDelegateService.setContentDescription(requireView(viewId, "contentDescription"), text)

    fun viewGetStateDescription(viewId: Long): String? =
        accessibilityDelegateService.getStateDescription(requireView(viewId, "stateDescription"))

    fun viewSetStateDescription(viewId: Long, text: String?) =
        accessibilityDelegateService.setStateDescription(requireView(viewId, "stateDescription"), text)

    fun viewGetTooltipText(viewId: Long): String? =
        accessibilityDelegateService.getTooltipText(requireView(viewId, "tooltipText"))

    fun viewSetTooltipText(viewId: Long, text: String?) =
        accessibilityDelegateService.setTooltipText(requireView(viewId, "tooltipText"), text)

    fun viewGetAccessibilityPaneTitle(viewId: Long): String? =
        accessibilityDelegateService.getAccessibilityPaneTitle(requireView(viewId, "accessibilityPaneTitle"))

    fun viewSetAccessibilityPaneTitle(viewId: Long, title: String?) =
        accessibilityDelegateService.setAccessibilityPaneTitle(requireView(viewId, "accessibilityPaneTitle"), title)

    fun viewGetIsAccessibilityHeading(viewId: Long): Boolean =
        accessibilityDelegateService.getIsAccessibilityHeading(requireView(viewId, "isAccessibilityHeading"))

    fun viewSetIsAccessibilityHeading(viewId: Long, v: Boolean) =
        accessibilityDelegateService.setIsAccessibilityHeading(requireView(viewId, "isAccessibilityHeading"), v)

    fun viewGetIsScreenReaderFocusable(viewId: Long): Boolean =
        accessibilityDelegateService.getIsScreenReaderFocusable(requireView(viewId, "isScreenReaderFocusable"))

    fun viewSetIsScreenReaderFocusable(viewId: Long, v: Boolean) =
        accessibilityDelegateService.setIsScreenReaderFocusable(requireView(viewId, "isScreenReaderFocusable"), v)

    fun viewGetAccessibilityLiveRegion(viewId: Long): String =
        accessibilityDelegateService.getAccessibilityLiveRegion(requireView(viewId, "accessibilityLiveRegion"))

    fun viewSetAccessibilityLiveRegion(viewId: Long, name: String): String =
        accessibilityDelegateService.setAccessibilityLiveRegion(requireView(viewId, "accessibilityLiveRegion"), name)

    fun viewGetImportantForAccessibility(viewId: Long): String =
        accessibilityDelegateService.getImportantForAccessibility(requireView(viewId, "importantForAccessibility"))

    fun viewSetImportantForAccessibility(viewId: Long, name: String): String =
        accessibilityDelegateService.setImportantForAccessibility(requireView(viewId, "importantForAccessibility"), name)

    fun viewGetAccessibilityDataSensitive(viewId: Long): String =
        accessibilityDelegateService.getAccessibilityDataSensitive(requireView(viewId, "accessibilityDataSensitive"))

    fun viewSetAccessibilityDataSensitive(viewId: Long, name: String): String =
        accessibilityDelegateService.setAccessibilityDataSensitive(requireView(viewId, "accessibilityDataSensitive"), name)

    fun viewGetLabelFor(viewId: Long): View? =
        accessibilityDelegateService.getLabelFor(requireView(viewId, "labelFor"))

    fun viewSetLabelFor(viewId: Long, targetId: Long) =
        accessibilityDelegateService.setLabelFor(
            requireView(viewId, "labelFor"),
            if (targetId == 0L) null else requireView(targetId, "labelFor"),
        )

    fun viewGetTraversalBefore(viewId: Long): View? =
        accessibilityDelegateService.getTraversalBefore(requireView(viewId, "accessibilityTraversalBefore"))

    fun viewSetTraversalBefore(viewId: Long, targetId: Long) =
        accessibilityDelegateService.setTraversalBefore(
            requireView(viewId, "accessibilityTraversalBefore"),
            if (targetId == 0L) null else requireView(targetId, "accessibilityTraversalBefore"),
        )

    fun viewGetTraversalAfter(viewId: Long): View? =
        accessibilityDelegateService.getTraversalAfter(requireView(viewId, "accessibilityTraversalAfter"))

    fun viewSetTraversalAfter(viewId: Long, targetId: Long) =
        accessibilityDelegateService.setTraversalAfter(
            requireView(viewId, "accessibilityTraversalAfter"),
            if (targetId == 0L) null else requireView(targetId, "accessibilityTraversalAfter"),
        )

    fun viewIsAccessibilityFocused(viewId: Long): Boolean =
        accessibilityDelegateService.isAccessibilityFocused(requireView(viewId, "isAccessibilityFocused"))

    fun viewGetAccessibilityRole(viewId: Long): String? =
        accessibilityDelegateService.getRole(requireView(viewId, "accessibilityRole"))

    fun viewSetAccessibilityRole(viewId: Long, role: String?): String =
        accessibilityDelegateService.setRole(requireView(viewId, "accessibilityRole"), role)

    fun viewGetAccessibilityCheckedJson(viewId: Long): String =
        accessibilityDelegateService.getCheckedJson(requireView(viewId, "accessibilityChecked"))

    fun viewSetAccessibilityCheckedJson(viewId: Long, json: String): String =
        accessibilityDelegateService.setCheckedJson(requireView(viewId, "accessibilityChecked"), json)

    fun viewGetAccessibilityActionsJson(viewId: Long): String =
        accessibilityDelegateService.getActionsJson(requireView(viewId, "accessibilityActions"))

    fun viewSetAccessibilityActionsJson(viewId: Long, json: String): String =
        accessibilityDelegateService.setActionsJson(requireView(viewId, "accessibilityActions"), json)

    fun viewGetAccessibilityRoleDescription(viewId: Long): String? =
        accessibilityDelegateService.getRoleDescription(requireView(viewId, "accessibilityRoleDescription"))

    fun viewSetAccessibilityRoleDescription(viewId: Long, desc: String?) =
        accessibilityDelegateService.setRoleDescription(requireView(viewId, "accessibilityRoleDescription"), desc)

    fun viewGetAccessibilityRangeInfoJson(viewId: Long): String =
        accessibilityDelegateService.getRangeInfoJson(requireView(viewId, "accessibilityRangeInfo"))

    fun viewSetAccessibilityRangeInfoJson(viewId: Long, json: String): String =
        accessibilityDelegateService.setRangeInfoJson(requireView(viewId, "accessibilityRangeInfo"), json)

    fun viewGetAccessibilityExpandedJson(viewId: Long): String =
        accessibilityDelegateService.getExpandedJson(requireView(viewId, "accessibilityExpanded"))

    fun viewSetAccessibilityExpandedJson(viewId: Long, json: String): String =
        accessibilityDelegateService.setExpandedJson(requireView(viewId, "accessibilityExpanded"), json)

    fun viewGetAccessibilityCollectionInfoJson(viewId: Long): String =
        accessibilityDelegateService.getCollectionInfoJson(requireView(viewId, "accessibilityCollectionInfo"))

    fun viewSetAccessibilityCollectionInfoJson(viewId: Long, json: String): String =
        accessibilityDelegateService.setCollectionInfoJson(requireView(viewId, "accessibilityCollectionInfo"), json)

    fun viewGetAccessibilityCollectionItemInfoJson(viewId: Long): String =
        accessibilityDelegateService.getCollectionItemInfoJson(requireView(viewId, "accessibilityCollectionItemInfo"))

    fun viewSetAccessibilityCollectionItemInfoJson(viewId: Long, json: String): String =
        accessibilityDelegateService.setCollectionItemInfoJson(requireView(viewId, "accessibilityCollectionItemInfo"), json)

    fun viewPerformAccessibilityAction(viewId: Long, actionName: String, argsJson: String?): Boolean =
        accessibilityDelegateService.performAccessibilityAction(
            requireView(viewId, "performAccessibilityAction"),
            actionName,
            argsJson,
        )

    // ---- WebView / android.webkit ----

    private fun requireWebView(id: Long, what: String): WebView =
        obj(id) as? WebView ?: throw NacreTypeError("$what: target is not a WebView")

    private fun requireWebSettings(id: Long, what: String): WebSettings =
        obj(id) as? WebSettings ?: throw NacreTypeError("$what: target is not a WebSettings")

    private fun requireCookieManager(id: Long, what: String): CookieManager =
        obj(id) as? CookieManager ?: throw NacreTypeError("$what: target is not a CookieManager")

    private fun requireWebStorage(id: Long, what: String): WebStorage =
        obj(id) as? WebStorage ?: throw NacreTypeError("$what: target is not a WebStorage")

    private fun requireBackForwardList(id: Long, what: String): WebBackForwardList =
        obj(id) as? WebBackForwardList ?: throw NacreTypeError("$what: target is not a WebBackForwardList")

    private fun requireHistoryItem(id: Long, what: String): WebHistoryItem =
        obj(id) as? WebHistoryItem ?: throw NacreTypeError("$what: target is not a WebHistoryItem")

    private fun requireWebMessagePort(id: Long, what: String): WebMessagePort =
        obj(id) as? WebMessagePort ?: throw NacreTypeError("$what: target is not a WebMessagePort")

    fun webViewCreate(actId: Long): WebView {
        val act = obj(actId) as? Activity ?: throw NacreTypeError("WebView: parameter 1 is not of type 'Activity'")
        return webViewService.createWebView(act)
    }

    fun webViewDestroy(wvId: Long) = webViewService.destroyWebView(requireWebView(wvId, "destroy"))

    fun webViewSettings(wvId: Long): WebSettings = requireWebView(wvId, "settings").settings

    fun webViewUrl(wvId: Long): String? = requireWebView(wvId, "url").url

    fun webViewOriginalUrl(wvId: Long): String? = requireWebView(wvId, "originalUrl").originalUrl

    fun webViewTitle(wvId: Long): String? = requireWebView(wvId, "title").title

    fun webViewProgress(wvId: Long): Int = requireWebView(wvId, "progress").progress

    fun webViewContentHeight(wvId: Long): Int = requireWebView(wvId, "contentHeight").contentHeight

    fun webViewFavicon(wvId: Long): Bitmap? = requireWebView(wvId, "favicon").favicon

    fun webViewCanGoBack(wvId: Long): Boolean = requireWebView(wvId, "canGoBack").canGoBack()

    fun webViewCanGoForward(wvId: Long): Boolean = requireWebView(wvId, "canGoForward").canGoForward()

    fun webViewCanGoBackOrForward(wvId: Long, steps: Int): Boolean =
        requireWebView(wvId, "canGoBackOrForward").canGoBackOrForward(steps)

    fun webViewLoadUrl(wvId: Long, url: String, headersJson: String?) =
        webViewService.loadUrl(requireWebView(wvId, "loadUrl"), url, headersJson)

    fun webViewPostUrl(wvId: Long, url: String, blobId: Long) {
        val wv = requireWebView(wvId, "postUrl")
        val blob = obj(blobId) as? NacreBlob ?: throw NacreTypeError("postUrl: expected binary data")
        wv.postUrl(url, blob.data)
    }

    fun webViewLoadData(wvId: Long, data: String, mimeType: String?, encoding: String?) =
        requireWebView(wvId, "loadData").loadData(data, mimeType, encoding)

    fun webViewLoadDataWithBaseURL(
        wvId: Long,
        baseUrl: String?,
        data: String,
        mimeType: String?,
        encoding: String?,
        historyUrl: String?,
    ) = requireWebView(wvId, "loadDataWithBaseURL").loadDataWithBaseURL(baseUrl, data, mimeType, encoding, historyUrl)

    fun webViewReload(wvId: Long) = requireWebView(wvId, "reload").reload()

    fun webViewStopLoading(wvId: Long) = requireWebView(wvId, "stopLoading").stopLoading()

    fun webViewGoBack(wvId: Long) = requireWebView(wvId, "goBack").goBack()

    fun webViewGoForward(wvId: Long) = requireWebView(wvId, "goForward").goForward()

    fun webViewGoBackOrForward(wvId: Long, steps: Int) =
        requireWebView(wvId, "goBackOrForward").goBackOrForward(steps)

    fun webViewClearCache(wvId: Long, includeDiskFiles: Boolean) =
        requireWebView(wvId, "clearCache").clearCache(includeDiskFiles)

    fun webViewClearFormData(wvId: Long) = requireWebView(wvId, "clearFormData").clearFormData()

    fun webViewClearHistory(wvId: Long) = requireWebView(wvId, "clearHistory").clearHistory()

    fun webViewClearMatches(wvId: Long) = requireWebView(wvId, "clearMatches").clearMatches()

    fun webViewClearSslPreferences(wvId: Long) = requireWebView(wvId, "clearSslPreferences").clearSslPreferences()

    fun webViewCopyBackForwardList(wvId: Long): WebBackForwardList =
        requireWebView(wvId, "copyBackForwardList").copyBackForwardList()

    fun webViewOnPause(wvId: Long) = requireWebView(wvId, "onPause").onPause()

    fun webViewOnResume(wvId: Long) = requireWebView(wvId, "onResume").onResume()

    fun webViewPauseTimers(wvId: Long) = requireWebView(wvId, "pauseTimers").pauseTimers()

    fun webViewResumeTimers(wvId: Long) = requireWebView(wvId, "resumeTimers").resumeTimers()

    fun webViewPageUp(wvId: Long, top: Boolean): Boolean = requireWebView(wvId, "pageUp").pageUp(top)

    fun webViewPageDown(wvId: Long, bottom: Boolean): Boolean = requireWebView(wvId, "pageDown").pageDown(bottom)

    fun webViewFlingScroll(wvId: Long, vx: Int, vy: Int) = requireWebView(wvId, "flingScroll").flingScroll(vx, vy)

    fun webViewZoomIn(wvId: Long): Boolean = requireWebView(wvId, "zoomIn").zoomIn()

    fun webViewZoomOut(wvId: Long): Boolean = requireWebView(wvId, "zoomOut").zoomOut()

    fun webViewZoomBy(wvId: Long, factor: Float) = requireWebView(wvId, "zoomBy").zoomBy(factor)

    fun webViewFindAllAsync(wvId: Long, find: String) = requireWebView(wvId, "findAllAsync").findAllAsync(find)

    fun webViewFindNext(wvId: Long, forward: Boolean) = requireWebView(wvId, "findNext").findNext(forward)

    fun webViewEvaluateJavascript(wvId: Long, script: String, cbId: Int) =
        webViewService.evaluateJavascript(requireWebView(wvId, "evaluateJavascript"), script, cbId)

    fun webViewCreateWebMessageChannel(wvId: Long): Array<WebMessagePort> =
        webViewService.createWebMessageChannel(requireWebView(wvId, "createWebMessageChannel"))

    fun webViewPostWebMessage(wvId: Long, data: String?, portIds: LongArray, targetOrigin: String) {
        val wv = requireWebView(wvId, "postWebMessage")
        val ports = if (portIds.isEmpty()) null else Array(portIds.size) { i ->
            requireWebMessagePort(portIds[i], "postWebMessage")
        }
        webViewService.postWebMessage(wv, data, ports, targetOrigin)
    }

    fun webViewCurrentPackageJson(): String = webViewService.currentWebViewPackageJson()

    fun webViewSetDebuggingEnabled(enabled: Boolean) = WebView.setWebContentsDebuggingEnabled(enabled)

    fun webViewClearClientCertPreferences(cbId: Int) = webViewService.clearClientCertPreferences(cbId)

    fun webSettingsBoolGet(id: Long, prop: String): Boolean {
        val s = requireWebSettings(id, prop)
        return when (prop) {
            "javaScriptEnabled" -> s.javaScriptEnabled
            "domStorageEnabled" -> s.domStorageEnabled
            "databaseEnabled" -> s.databaseEnabled
            "allowFileAccess" -> s.allowFileAccess
            "allowContentAccess" -> s.allowContentAccess
            "allowFileAccessFromFileURLs" -> @Suppress("DEPRECATION") s.allowFileAccessFromFileURLs
            "allowUniversalAccessFromFileURLs" -> @Suppress("DEPRECATION") s.allowUniversalAccessFromFileURLs
            "javaScriptCanOpenWindowsAutomatically" -> s.javaScriptCanOpenWindowsAutomatically
            "supportMultipleWindows" -> s.supportMultipleWindows()
            "supportZoom" -> s.supportZoom()
            "loadsImagesAutomatically" -> s.loadsImagesAutomatically
            "blockNetworkImage" -> s.blockNetworkImage
            "blockNetworkLoads" -> s.blockNetworkLoads
            "mediaPlaybackRequiresUserGesture" -> s.mediaPlaybackRequiresUserGesture
            "useWideViewPort" -> s.useWideViewPort
            "loadWithOverviewMode" -> s.loadWithOverviewMode
            "builtInZoomControls" -> s.builtInZoomControls
            "displayZoomControls" -> s.displayZoomControls
            "safeBrowsingEnabled" -> s.safeBrowsingEnabled
            "offscreenPreRaster" -> s.offscreenPreRaster
            "algorithmicDarkeningAllowed" -> Build.VERSION.SDK_INT >= 33 && s.isAlgorithmicDarkeningAllowed
            else -> false
        }
    }

    fun webSettingsBoolSet(id: Long, prop: String, v: Boolean) {
        val s = requireWebSettings(id, prop)
        when (prop) {
            "javaScriptEnabled" -> s.javaScriptEnabled = v
            "domStorageEnabled" -> s.domStorageEnabled = v
            "databaseEnabled" -> s.databaseEnabled = v
            "allowFileAccess" -> s.allowFileAccess = v
            "allowContentAccess" -> s.allowContentAccess = v
            "allowFileAccessFromFileURLs" -> @Suppress("DEPRECATION") { s.allowFileAccessFromFileURLs = v }
            "allowUniversalAccessFromFileURLs" -> @Suppress("DEPRECATION") { s.allowUniversalAccessFromFileURLs = v }
            "javaScriptCanOpenWindowsAutomatically" -> s.javaScriptCanOpenWindowsAutomatically = v
            "supportMultipleWindows" -> s.setSupportMultipleWindows(v)
            "supportZoom" -> s.setSupportZoom(v)
            "loadsImagesAutomatically" -> s.loadsImagesAutomatically = v
            "blockNetworkImage" -> s.blockNetworkImage = v
            "blockNetworkLoads" -> s.blockNetworkLoads = v
            "mediaPlaybackRequiresUserGesture" -> s.mediaPlaybackRequiresUserGesture = v
            "useWideViewPort" -> s.useWideViewPort = v
            "loadWithOverviewMode" -> s.loadWithOverviewMode = v
            "builtInZoomControls" -> s.builtInZoomControls = v
            "displayZoomControls" -> s.displayZoomControls = v
            "safeBrowsingEnabled" -> s.safeBrowsingEnabled = v
            "offscreenPreRaster" -> s.offscreenPreRaster = v
            "algorithmicDarkeningAllowed" -> if (Build.VERSION.SDK_INT >= 33) s.isAlgorithmicDarkeningAllowed = v
        }
    }

    fun webSettingsIntGet(id: Long, prop: String): Int {
        val s = requireWebSettings(id, prop)
        return when (prop) {
            "defaultFontSize" -> s.defaultFontSize
            "defaultFixedFontSize" -> s.defaultFixedFontSize
            "minimumFontSize" -> s.minimumFontSize
            "minimumLogicalFontSize" -> s.minimumLogicalFontSize
            "textZoom" -> s.textZoom
            else -> 0
        }
    }

    fun webSettingsIntSet(id: Long, prop: String, v: Int) {
        val s = requireWebSettings(id, prop)
        when (prop) {
            "defaultFontSize" -> s.defaultFontSize = v
            "defaultFixedFontSize" -> s.defaultFixedFontSize = v
            "minimumFontSize" -> s.minimumFontSize = v
            "minimumLogicalFontSize" -> s.minimumLogicalFontSize = v
            "textZoom" -> s.textZoom = v
        }
    }

    fun webSettingsStringGet(id: Long, prop: String): String {
        val s = requireWebSettings(id, prop)
        return when (prop) {
            "userAgentString" -> s.userAgentString ?: ""
            "defaultTextEncodingName" -> s.defaultTextEncodingName ?: ""
            else -> ""
        }
    }

    fun webSettingsStringSet(id: Long, prop: String, v: String) {
        val s = requireWebSettings(id, prop)
        when (prop) {
            "userAgentString" -> s.userAgentString = v
            "defaultTextEncodingName" -> s.defaultTextEncodingName = v
        }
    }

    fun webSettingsCacheModeGet(id: Long): String =
        WebViewBridge.cacheModeName(requireWebSettings(id, "cacheMode").cacheMode)

    fun webSettingsCacheModeSet(id: Long, name: String): String = try {
        requireWebSettings(id, "cacheMode").cacheMode = WebViewBridge.cacheModeCode(name)
        ""
    } catch (e: NacreTypeError) {
        e.message ?: "invalid cacheMode"
    }

    fun webSettingsMixedContentGet(id: Long): String =
        WebViewBridge.mixedContentName(requireWebSettings(id, "mixedContentMode").mixedContentMode)

    fun webSettingsMixedContentSet(id: Long, name: String): String = try {
        requireWebSettings(id, "mixedContentMode").mixedContentMode = WebViewBridge.mixedContentCode(name)
        ""
    } catch (e: NacreTypeError) {
        e.message ?: "invalid mixedContentMode"
    }

    fun webSettingsDefaultUserAgent(): String = webViewService.defaultUserAgent()

    fun cookieManagerGetInstance(): CookieManager = CookieManager.getInstance()

    fun cookieManagerAcceptCookie(id: Long): Boolean =
        requireCookieManager(id, "acceptCookie").acceptCookie()

    fun cookieManagerSetAcceptCookie(id: Long, accept: Boolean) =
        requireCookieManager(id, "setAcceptCookie").setAcceptCookie(accept)

    fun cookieManagerAcceptThirdParty(id: Long, wvId: Long): Boolean =
        requireCookieManager(id, "acceptThirdPartyCookies")
            .acceptThirdPartyCookies(requireWebView(wvId, "acceptThirdPartyCookies"))

    fun cookieManagerSetAcceptThirdParty(id: Long, wvId: Long, accept: Boolean) =
        requireCookieManager(id, "setAcceptThirdPartyCookies")
            .setAcceptThirdPartyCookies(requireWebView(wvId, "setAcceptThirdPartyCookies"), accept)

    fun cookieManagerSetCookie(id: Long, url: String, value: String, cbId: Int) {
        requireCookieManager(id, "setCookie")
        webViewService.setCookie(url, value, cbId)
    }

    fun cookieManagerGetCookie(id: Long, url: String): String? =
        requireCookieManager(id, "getCookie").getCookie(url)

    fun cookieManagerRemoveSessionCookies(id: Long, cbId: Int) {
        requireCookieManager(id, "removeSessionCookies")
        webViewService.removeSessionCookies(cbId)
    }

    fun cookieManagerRemoveAllCookies(id: Long, cbId: Int) {
        requireCookieManager(id, "removeAllCookies")
        webViewService.removeAllCookies(cbId)
    }

    fun cookieManagerHasCookies(id: Long): Boolean =
        requireCookieManager(id, "hasCookies").hasCookies()

    fun cookieManagerFlush(id: Long) = requireCookieManager(id, "flush").flush()

    fun webStorageGetInstance(): WebStorage = WebStorage.getInstance()

    fun webStorageDeleteOrigin(id: Long, origin: String) =
        requireWebStorage(id, "deleteOrigin").deleteOrigin(origin)

    fun webStorageDeleteAllData(id: Long) =
        requireWebStorage(id, "deleteAllData").deleteAllData()

    fun webStorageGetOrigins(id: Long, cbId: Int) {
        requireWebStorage(id, "getOrigins")
        webViewService.webStorageGetOrigins(cbId)
    }

    fun webStorageGetQuota(id: Long, origin: String, cbId: Int) {
        requireWebStorage(id, "getQuotaForOrigin")
        webViewService.webStorageGetQuota(origin, cbId)
    }

    fun webStorageGetUsage(id: Long, origin: String, cbId: Int) {
        requireWebStorage(id, "getUsageForOrigin")
        webViewService.webStorageGetUsage(origin, cbId)
    }

    fun bfListCurrentIndex(id: Long): Int =
        requireBackForwardList(id, "currentIndex").currentIndex

    fun bfListSize(id: Long): Int =
        requireBackForwardList(id, "size").size

    fun bfListCurrentItem(id: Long): WebHistoryItem? =
        requireBackForwardList(id, "currentItem").currentItem

    fun bfListGetItemAtIndex(id: Long, index: Int): WebHistoryItem? {
        val list = requireBackForwardList(id, "getItemAtIndex")
        if (index < 0 || index >= list.size) return null
        return list.getItemAtIndex(index)
    }

    fun historyItemUrl(id: Long): String = requireHistoryItem(id, "url").url ?: ""

    fun historyItemOriginalUrl(id: Long): String = requireHistoryItem(id, "originalUrl").originalUrl ?: ""

    fun historyItemTitle(id: Long): String = requireHistoryItem(id, "title").title ?: ""

    fun historyItemFavicon(id: Long): Bitmap? = requireHistoryItem(id, "favicon").favicon

    fun webMessagePortPostMessage(id: Long, data: String?, portIds: LongArray) {
        val port = requireWebMessagePort(id, "postMessage")
        val ports = if (portIds.isEmpty()) null else Array(portIds.size) { i ->
            requireWebMessagePort(portIds[i], "postMessage")
        }
        webViewService.postPortMessage(port, data, ports)
    }

    fun webMessagePortClose(id: Long) = requireWebMessagePort(id, "close").close()

    fun webMessagePortTakePorts(token: Int): Array<WebMessagePort> = webViewService.takeMessagePorts(token)

    fun webViewFeatureIsSupported(feature: String): Boolean =
        webViewService.isFeatureSupported(feature)

    fun webViewCompatAddDocumentStartJavaScript(wvId: Long, script: String, rulesJson: String): ScriptHandler =
        webViewService.addDocumentStartJavaScript(
            requireWebView(wvId, "addDocumentStartJavaScript"),
            script,
            rulesJson,
        )

    // ---- VelocityTracker & ScaleGestureDetector ----

    private fun requireVelocityTracker(id: Long, what: String): VelocityTracker =
        obj(id) as? VelocityTracker ?: throw NacreTypeError("$what: target is not a VelocityTracker")

    private fun requireScaleDetector(id: Long, what: String): NacreScaleGestureDetector =
        obj(id) as? NacreScaleGestureDetector ?: throw NacreTypeError("$what: target is not a ScaleGestureDetector")

    fun velocityTrackerObtain(): VelocityTracker = gestureCoordinator.obtainVelocityTracker()

    fun velocityTrackerRecycle(id: Long) =
        gestureCoordinator.recycleVelocityTracker(requireVelocityTracker(id, "recycle"))

    fun velocityTrackerAddMovementJson(id: Long, type: String, json: String) =
        gestureCoordinator.addMovementFromJson(requireVelocityTracker(id, "addMovement"), type, json)

    fun velocityTrackerComputeCurrentVelocity(id: Long, units: Int, maxVelocity: Float) =
        gestureCoordinator.computeCurrentVelocity(requireVelocityTracker(id, "computeCurrentVelocity"), units, maxVelocity)

    fun velocityTrackerGetXVelocity(id: Long, pointerId: Int): Float =
        gestureCoordinator.getXVelocity(requireVelocityTracker(id, "getXVelocity"), pointerId)

    fun velocityTrackerGetYVelocity(id: Long, pointerId: Int): Float =
        gestureCoordinator.getYVelocity(requireVelocityTracker(id, "getYVelocity"), pointerId)

    fun scaleGestureDetectorCreate(actId: Long): NacreScaleGestureDetector {
        val act = obj(actId) as? Activity
            ?: throw NacreTypeError("ScaleGestureDetector: parameter 1 is not of type 'Activity'")
        return gestureCoordinator.createScaleGestureDetector(act)
    }

    fun scaleGestureDetectorOnTouchEventJson(id: Long, type: String, json: String): Boolean =
        gestureCoordinator.onTouchEventFromJson(requireScaleDetector(id, "onTouchEvent"), type, json)

    fun scaleGestureDetectorIsInProgress(id: Long): Boolean =
        requireScaleDetector(id, "isInProgress").detector.isInProgress

    fun scaleGestureDetectorIsQuickScaleEnabled(id: Long): Boolean =
        requireScaleDetector(id, "isQuickScaleEnabled").detector.isQuickScaleEnabled

    fun setScaleGestureDetectorIsQuickScaleEnabled(id: Long, on: Boolean) {
        requireScaleDetector(id, "isQuickScaleEnabled").detector.isQuickScaleEnabled = on
    }

    fun scaleGestureDetectorIsStylusScaleEnabled(id: Long): Boolean =
        requireScaleDetector(id, "isStylusScaleEnabled").detector.isStylusScaleEnabled

    fun setScaleGestureDetectorIsStylusScaleEnabled(id: Long, on: Boolean) {
        requireScaleDetector(id, "isStylusScaleEnabled").detector.isStylusScaleEnabled = on
    }

    fun scaleGestureDetectorScaleFactor(id: Long): Float =
        requireScaleDetector(id, "scaleFactor").detector.scaleFactor

    fun scaleGestureDetectorFocusX(id: Long): Float =
        requireScaleDetector(id, "focusX").detector.focusX

    fun scaleGestureDetectorFocusY(id: Long): Float =
        requireScaleDetector(id, "focusY").detector.focusY

    fun scaleGestureDetectorCurrentSpan(id: Long): Float =
        requireScaleDetector(id, "currentSpan").detector.currentSpan

    fun scaleGestureDetectorCurrentSpanX(id: Long): Float =
        requireScaleDetector(id, "currentSpanX").detector.currentSpanX

    fun scaleGestureDetectorCurrentSpanY(id: Long): Float =
        requireScaleDetector(id, "currentSpanY").detector.currentSpanY

    fun scaleGestureDetectorPreviousSpan(id: Long): Float =
        requireScaleDetector(id, "previousSpan").detector.previousSpan

    fun scaleGestureDetectorPreviousSpanX(id: Long): Float =
        requireScaleDetector(id, "previousSpanX").detector.previousSpanX

    fun scaleGestureDetectorPreviousSpanY(id: Long): Float =
        requireScaleDetector(id, "previousSpanY").detector.previousSpanY

    fun scaleGestureDetectorEventTime(id: Long): Long =
        requireScaleDetector(id, "eventTime").detector.eventTime

    fun scaleGestureDetectorTimeDelta(id: Long): Long =
        requireScaleDetector(id, "timeDelta").detector.timeDelta

    fun scriptHandlerRemove(id: Long) {
        val sh = obj(id) as? ScriptHandler ?: throw NacreTypeError("remove: target is not a ScriptHandler")
        sh.remove()
    }

    fun close() {
        biometricCoordinator.close()
        appLifecycle.close()
        connectivityBridge.close()
        storageBridge.close()
        clipboardBridge.close()
        animatorBridge.close()
        imageServices.close()
        listExtras.close()
        contentResolverService.close()
        receiveContentService.close()
        shareService.close()
        nativeModulesService.close()
        notificationService.close()
        locationService.close()
        mediaService.close()
        accessibilityService.close()
        webViewService.close()
        fetch.close()
        subtleCrypto.close()
        readWork.shutdownNow()
        for (d in domains) d.close()
    }

    // Writes an exception as the message the engine understands: argument errors are a plain
    // message (JS throws TypeError); for those thrown by Java itself, "\u0001ClassName\u0001" is
    // put in front, and JS gets an Error whose name is that class name
    fun errorText(error: Throwable): ByteArray {
        val text = when (error) {
            is NacreTypeError -> error.message ?: "TypeError"
            is NacreRangeError -> "\u0001RangeError\u0001${error.message ?: "RangeError"}"
            is NacreInvalidStateError -> "\u0001InvalidStateError\u0001${error.message ?: "InvalidStateError"}"
            // Java heap exhausted: RangeError, like other out-of-memory cases, without Java's class
            // name
            is OutOfMemoryError -> "\u0001RangeError\u0001${outOfMemoryText(error)}"
            else -> "\u0001${error.javaClass.simpleName}\u0001${error.message ?: ""}"
        }
        return text.toByteArray(Charsets.UTF_8)
    }
}
