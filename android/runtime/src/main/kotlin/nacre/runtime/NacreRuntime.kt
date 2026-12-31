// Entry point of the runtime on the Kotlin side: creates the engine, runs the built-in scripts,
// executes the App's scripts, shuts the engine down, plus the event loop's wiring (timer wakeups,
// posted tasks, GC while the main thread is idle). No scheduling: what the App does is decided
// entirely by JS.
//
// The runtime lives and dies with the App's process: the host shell creates it in
// Application.onCreate; activities come and go, activitycreate / activitydestroy are sent on
// application when they are created and destroyed, and the runtime does not close with an activity.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.MessageQueue
import kotlin.math.ceil

class NacreRuntime private constructor(
    private val app: Application,
    extensionFactories: List<(DomainHost) -> Domain>,
) : AutoCloseable {
    private var handle = 0L

    // The layer between native objects and the engine. System callbacks (such as a click) come in
    // and are dispatched to JS on the next turn: native notifications do not enter JS on the spot,
    // same as iOS Settling async calls: whatever thread they come from, they are moved to the main
    // thread and then handed to the engine
    private val settle = object : Settle {
        override fun json(callId: Int, json: String) = onMain {
            nativeSettleJson(handle, callId, json.toByteArray(Charsets.UTF_8))
        }
        override fun bytes(callId: Int, data: ByteArray) = onMain { nativeSettleBytes(handle, callId, data) }
        override fun obj(callId: Int, value: Any) = onMain {
            nativeSettleObject(handle, callId, bridge.intern(value), bridge.className(value))
        }
        override fun reject(callId: Int, name: String, message: String) = onMain {
            nativeReject(handle, callId, name, message.toByteArray(Charsets.UTF_8))
        }
    }

    // Done after posting to the end of the main-thread queue (doing it on the spot would settle
    // before JS has the Promise)
    private fun onMain(block: () -> Unit) {
        handler.post { if (handle != 0L) block() }
    }

    // If, by the time the event is dispatched, the target has already been released along with its
    // destroyed activity (forgetActivity), it is not sent
    private val bridge: NativeBridge = NativeBridge(app, settle, object : NativeBridge.Emitter {
        override fun plain(target: Any, type: String) = onMain {
            if (!bridge.isGone(target)) nativeEmitObjectEvent(handle, bridge.intern(target), bridge.className(target), type)
        }
        override fun json(target: Any, type: String, json: String, eventClass: String) = onMain {
            if (!bridge.isGone(target)) {
                nativeEmitObjectEventJson(handle, bridge.intern(target), bridge.className(target), type,
                                          json.toByteArray(Charsets.UTF_8), eventClass)
            }
        }
        override fun obj(target: Any, type: String, payload: Any, eventClass: String) = onMain {
            if (!bridge.isGone(target)) {
                nativeEmitObjectEventWith(handle, bridge.intern(target), bridge.className(target), type,
                                          bridge.intern(payload), bridge.className(payload), eventClass)
            }
        }
        override fun plainNow(target: Any, type: String) {
            if (handle != 0L && !bridge.isGone(target)) {
                nativeEmitObjectEvent(handle, bridge.intern(target), bridge.className(target), type)
            }
        }
        override fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean): Boolean {
            if (handle == 0L || bridge.isGone(target)) return false
            return nativeEmitObjectEventJsonNow(handle, bridge.intern(target), bridge.className(target), type,
                                                json.toByteArray(Charsets.UTF_8), eventClass, cancelable)
        }
    }, extensionFactories, onMemoryPressure = {
        onMain {
            nativeNotifyMemoryPressure(handle)
            bridge.sweep()
        }
    }, onIdsForgotten = { ids ->
        if (handle != 0L && ids.isNotEmpty()) nativeForgetIds(handle, ids.toLongArray())
    }, invokeCallback = { callbackId, argsJson ->
        onMain {
            nativeCallCallbackJson(handle, callbackId, argsJson.toByteArray(Charsets.UTF_8))
        }
    }, invokeCallbackNow = { callbackId, argsJson ->
        if (handle != 0L) nativeCallCallbackJson(handle, callbackId, argsJson.toByteArray(Charsets.UTF_8))
    }, releaseCallback = { callbackId ->
        if (handle != 0L) nativeReleaseCallback(handle, callbackId)
    })

    // The engine's wakeups and posted tasks all go on this main-thread Handler, in the same queue
    // as other main-thread messages, so the order is deterministic (iOS uses the main queue, for
    // the same reason)
    private val handler = Handler(Looper.getMainLooper())

    // The "generation" of timer wakeups. The order in which timers fire is decided by the engine's
    // heap; this only wakes it up. Each new arrangement invalidates the old one: when an old
    // message wakes up on time and finds the generation does not match, it does nothing
    private var wakeupGeneration = 0L

    // When the main thread's message queue becomes empty, the idle time is given to V8 for
    // incremental GC. Returning true keeps it installed, called every time the queue becomes empty
    private val idleHandler = MessageQueue.IdleHandler {
        if (handle != 0L) {
            nativeRunIdleTasks(handle, IDLE_SECONDS)
            bridge.sweep()
        }
        true
    }

    // ---- Activities coming and going ----
    //
    // Only NacreActivity and its subclasses are recognized. Both are dispatched synchronously:
    //   created:   onActivityPostCreated, after the activity's onCreate (including the host shell's
    //              own code) has fully run and before onStart. Listeners subscribed in it receive
    //              start and resume, and content set in it makes the first frame (measured)
    //   destroyed: onActivityDestroyed, inside the activity's onDestroy, while the views are still
    //              there. After the dispatch, native lets go of the activity itself and the objects
    //              created with it, regardless of whether JS still holds them. Done at the end of
    //              the queue: events already queued before destruction (the activity's stop) reach
    //              JS first, still on the original object
    private val activityCallbacks = object : Application.ActivityLifecycleCallbacks {
        override fun onActivityPostCreated(activity: Activity, savedInstanceState: Bundle?) {
            if (activity is NacreActivity) emitActivityEvent("activitycreate", activity)
        }
        override fun onActivityDestroyed(activity: Activity) {
            if (activity !is NacreActivity) return
            emitActivityEvent("activitydestroy", activity)
            bridge.cancelAnimationsForActivity(activity)
            onMain { bridge.forgetActivity(activity) }
        }
        override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {}
        override fun onActivityStarted(activity: Activity) {}
        override fun onActivityResumed(activity: Activity) {}
        override fun onActivityPaused(activity: Activity) {}
        override fun onActivityStopped(activity: Activity) {}
        override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
    }

    private fun emitActivityEvent(type: String, activity: Activity) {
        if (handle == 0L) return
        nativeEmitAppEventWithObject(handle, type, "activity", bridge.intern(activity), bridge.className(activity))
    }

    // Executes a script. If there is an uncaught exception, the error has already been logged to
    // logcat and false is returned
    fun evaluate(name: String, source: ByteArray): Boolean {
        checkOpen()
        return nativeEvaluate(handle, name.toByteArray(Charsets.UTF_8), source)
    }

    override fun close() {
        checkThread()
        if (handle == 0L) return
        app.unregisterActivityLifecycleCallbacks(activityCallbacks)
        Looper.myQueue().removeIdleHandler(idleHandler)
        handler.removeCallbacksAndMessages(null)
        bridge.close()
        nativeDestroy(handle)
        handle = 0L
    }

    private fun checkOpen() {
        checkThread()
        check(handle != 0L) { "NacreRuntime is closed" }
    }

    // ---- The two calls native makes back in (JNI looks them up by name; renaming requires
    // changing NacreJni.cpp too) ----

    @Suppress("unused")
    private fun scheduleWakeup(delayMs: Double) {
        val generation = ++wakeupGeneration
        if (delayMs < 0) return  // the heap is empty: only invalidate, do not schedule a new one
        val wake = Runnable {
            if (handle != 0L && generation == wakeupGeneration) nativeFireDueTimers(handle)
        }
        // Zero delay posts straight to the end of the queue, without postDelayed. Milliseconds are
        // rounded up: waking early would find nothing due in that round
        if (delayMs <= 0) handler.post(wake) else handler.postDelayed(wake, ceil(delayMs).toLong())
    }

    @Suppress("unused")
    private fun postTask(id: Long) {
        handler.post { if (handle != 0L) nativeRunTask(handle, id) }
    }

    companion object {
        init {
            System.loadLibrary("nacre")
        }

        // Location of the built-in scripts in the package: the ones from core/builtin/parts/ that
        // Android uses, plus runtime/src/main/builtin/parts/, merged into this one directory at
        // build time (see runtime/build.gradle.kts)
        private const val PARTS_DIR = "nacre/parts"
        private const val IDLE_SECONDS = 0.005

        // Creates a runtime and runs all built-in scripts in file-name order. JS runs on the main
        // thread, and every engine method may only be called on the main thread.
        //
        // The host shell calls this in Application.onCreate, one per process, and then evaluates
        // main.js. Activities coming and going are subscribed here: the system creates the first
        // activity only after Application.onCreate returns, so the first activity also goes through
        // this path, and main.js always runs first
        fun create(app: Application): NacreRuntime {
            checkThread()
            val assets = app.assets
            val extensions = NacreExtensions.resolveForRuntime(app)
            val runtime = NacreRuntime(app, extensions.domainFactories)
            runtime.handle = nativeCreate(runtime, runtime.bridge)
            val names = assets.list(PARTS_DIR).orEmpty().filter { it.endsWith(".js") }.sorted()
            var nativeRegistered = false
            for (name in names) {
                if (!nativeRegistered && name >= "20") {
                    nativeRegisterBindings(runtime.handle, Build.VERSION.SDK_INT)
                    nativeRegistered = true
                }
                val source = assets.open("$PARTS_DIR/$name").use { it.readBytes() }
                // Script names are the same as on iOS and show up in stack traces
                val scriptName = "nacre:internal/parts/$name"
                // Any failure is fatal: the later scripts would keep running on a half-loaded state
                check(nativeRunBuiltinPart(runtime.handle, scriptName.toByteArray(Charsets.UTF_8), source)) {
                    "Nacre builtin script failed: $scriptName"
                }
            }
            if (!nativeRegistered) {
                nativeRegisterBindings(runtime.handle, Build.VERSION.SDK_INT)
            }
            for (assetPath in extensions.builtinParts) {
                val source = try {
                    assets.open(assetPath).use { it.readBytes() }
                } catch (e: Throwable) {
                    android.util.Log.e("Nacre", "extension error: could not read $assetPath", e)
                    throw IllegalStateException("Nacre extension builtin script missing: $assetPath", e)
                }
                val scriptName = "nacre:extension/$assetPath"
                val ok = nativeRunBuiltinPart(runtime.handle, scriptName.toByteArray(Charsets.UTF_8), source)
                if (!ok) {
                    android.util.Log.e("Nacre", "extension error: builtin script failed: $scriptName")
                }
                check(ok) { "Nacre extension builtin script failed: $scriptName" }
            }
            nativeFinishBuiltinParts(runtime.handle)
            Looper.myQueue().addIdleHandler(runtime.idleHandler)
            app.registerActivityLifecycleCallbacks(runtime.activityCallbacks)
            return runtime
        }

        val v8Version: String
            get() = nativeV8Version()

        private fun checkThread() {
            check(Looper.myLooper() == Looper.getMainLooper()) {
                "NacreRuntime must be used on the main thread"
            }
        }

        @JvmStatic private external fun nativeCreate(self: NacreRuntime, bridge: NativeBridge): Long
        @JvmStatic private external fun nativeRunBuiltinPart(handle: Long, name: ByteArray, source: ByteArray): Boolean
        @JvmStatic private external fun nativeRegisterBindings(handle: Long, sdkInt: Int)
        @JvmStatic private external fun nativeForgetIds(handle: Long, ids: LongArray)
        @JvmStatic private external fun nativeFinishBuiltinParts(handle: Long)
        @JvmStatic private external fun nativeEvaluate(handle: Long, name: ByteArray, source: ByteArray): Boolean
        @JvmStatic private external fun nativeFireDueTimers(handle: Long)
        @JvmStatic private external fun nativeRunTask(handle: Long, id: Long)
        @JvmStatic private external fun nativeRunIdleTasks(handle: Long, seconds: Double)
        @JvmStatic private external fun nativeNotifyMemoryPressure(handle: Long)
        @JvmStatic private external fun nativeEmitObjectEvent(handle: Long, id: Long, className: String, type: String)
        @JvmStatic private external fun nativeEmitObjectEventJson(
            handle: Long, id: Long, className: String, type: String, json: ByteArray, eventClass: String)
        @JvmStatic private external fun nativeEmitObjectEventJsonNow(
            handle: Long, id: Long, className: String, type: String, json: ByteArray, eventClass: String,
            cancelable: Boolean): Boolean
        @JvmStatic private external fun nativeEmitObjectEventWith(
            handle: Long, id: Long, className: String, type: String,
            payloadId: Long, payloadClass: String, eventClass: String)
        @JvmStatic private external fun nativeEmitAppEventWithObject(
            handle: Long, type: String, key: String, id: Long, className: String)
        @JvmStatic private external fun nativeSettleJson(handle: Long, callId: Int, json: ByteArray)
        @JvmStatic private external fun nativeSettleBytes(handle: Long, callId: Int, data: ByteArray)
        @JvmStatic private external fun nativeSettleObject(handle: Long, callId: Int, id: Long, className: String)
        @JvmStatic private external fun nativeCallCallbackJson(handle: Long, callbackId: Int, argsJson: ByteArray)
        @JvmStatic private external fun nativeReleaseCallback(handle: Long, callbackId: Int)
        @JvmStatic private external fun nativeReject(handle: Long, callId: Int, name: String, message: ByteArray)
        @JvmStatic private external fun nativeDestroy(handle: Long)
        @JvmStatic private external fun nativeV8Version(): String
    }
}
