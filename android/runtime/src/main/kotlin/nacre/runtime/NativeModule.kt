// Native modules: bring in your own native code and let JS call it. This file is the public
// interface a module is written against; the runtime's side is in NativeModulesDomain.kt, and the
// JS side (application.nativeModules) in builtin/parts/45-native-modules.js.
//
// A module has a name, with three kinds of things under it:
//
//   sync methods    in JS module.call('name', ...args), the return value comes back right away
//   async methods   in JS module.callAsync('name', ...args), a Promise
//   events          in JS module.addEventListener('type', listener)
//
// ---- Values ----
//
// Arguments, return values and event data are all of the kinds below, nestable in each other:
//
//   JS                      Kotlin
//   null / undefined        null (Unit returned by a handler also counts as null)
//   true / false            Boolean
//   number                  Double (what JS hands over is always a Double; returns may also be
//                           Int, Long or Float)
//   string                  String
//   array                   List
//   object                  Map<String, *>
//   ArrayBuffer             ByteArray
//
// Anything else (a Date, a Uri, your own classes…) can't get across: returning such a value gives
// JS a TypeError; it isn't quietly replaced with something else. Non-finite numbers can't either.
//
// ---- Threads ----
//
// Handlers are always called on the main thread (JS is on the main thread). While a sync method
// runs, JS and the UI are both waiting, so it must be fast; make slow work an async method, send it
// to another thread yourself, and call resolve or reject when done. resolve, reject and emit can be
// called on any thread.
//
// ---- Registration ----
//
// Write a Kotlin object or a class implementing NativeModuleProvider (a class needs a constructor
// that takes no arguments), and name it in the module library's AndroidManifest.xml:
//
//     <application>
//         <meta-data android:name="com.example.risk.RiskModules" android:value="nacre.module.provider" />
//     </application>
//
// The manifests are merged into the app's, so the host writes no code. The first time JS reads
// application.nativeModules, the runtime takes each provider once (an object's INSTANCE, or a new
// instance of the class), on the main thread, and registers the modules it returns. Nothing of a
// module library runs before that, so JS decides when, for instance after the user has agreed to
// the privacy policy. A provider that throws anything, an Error included, is skipped with a
// warning.
package nacre.runtime

import android.app.Activity
import android.app.Application
import java.util.concurrent.ConcurrentHashMap

/**
 * Hands the runtime the modules of a library. Named in the library's AndroidManifest.xml (a
 * `<meta-data>` whose value is `nacre.module.provider`). A Kotlin object, or a class the runtime
 * creates through its constructor without arguments.
 */
fun interface NativeModuleProvider {
    /** Called once, on the main thread, the first time JS reads `application.nativeModules`. */
    fun nativeModules(context: NativeModuleContext): List<NativeModule>
}

/** Callback for `Activity.onRequestPermissionsResult` forwarded to native modules. */
fun interface NativeModuleRequestPermissionsResultListener {
    fun onRequestPermissionsResult(
        activity: Activity,
        requestCode: Int,
        permissions: Array<String>,
        grantResults: IntArray,
    ): Boolean
}

/** What a module is given to work with. */
class NativeModuleContext internal constructor(
    /** The app itself. */
    val application: Application,
    private val activity: () -> Activity?,
    private val addPermissionsListener: (NativeModuleRequestPermissionsResultListener) -> Unit = {},
    private val removePermissionsListener: (NativeModuleRequestPermissionsResultListener) -> Unit = {},
) {
    /**
     * The app's activity that was last in front and has not been destroyed. While there is none, the
     * one being created (so a module called from `activitycreate` gets it); null when there is no
     * activity. Only the activities the runtime hands to JS count (NacreActivity and its
     * subclasses), not the activities a third-party SDK opens itself. Read it on the main thread.
     */
    val currentActivity: Activity?
        get() = activity()

    fun addOnRequestPermissionsResultListener(listener: NativeModuleRequestPermissionsResultListener) =
        addPermissionsListener(listener)

    fun removeOnRequestPermissionsResultListener(listener: NativeModuleRequestPermissionsResultListener) =
        removePermissionsListener(listener)
}

/**
 * A native module: a name, with methods and events under it.
 *
 * Create it, add the methods and events, and return it from a [NativeModuleProvider]. Nothing can
 * be added once it is registered; firing events is what happens after registration.
 *
 * @param name what JS passes to `application.nativeModules.get(name)`. It must be unique in the
 *   whole app, so avoid generic names: include your package name or product name.
 */
class NativeModule(val name: String) {

    /** Handler of a sync method. Called on the main thread; the return value goes to JS. */
    fun interface Method {
        /**
         * To report an error, throw. A [NativeModuleException] gives JS an Error with its name,
         * message and code; any other exception gives an Error named after its simple class name.
         */
        fun invoke(arguments: List<Any?>): Any?
    }

    /**
     * Handler of an async method. Called on the main thread and must return quickly: send slow work
     * to another thread yourself, and call [NativeModulePromise.resolve] or
     * [NativeModulePromise.reject] when done. Throwing here rejects the promise.
     */
    fun interface AsyncMethod {
        fun invoke(arguments: List<Any?>, promise: NativeModulePromise)
    }

    internal class Entry(val handler: Any, val isAsync: Boolean)

    internal val methods = LinkedHashMap<String, Entry>()
    internal val events = LinkedHashSet<String>()

    // Event names JS listens to. Written on the main thread, read by emit on any thread
    internal val listened: MutableSet<String> = ConcurrentHashMap.newKeySet()

    internal interface Registry {
        fun emit(module: NativeModule, type: String, detail: Any?)
    }

    internal interface Settlement {
        fun resolve(value: Any?)
        fun reject(error: Throwable)
    }

    @Volatile
    internal var registry: Registry? = null

    init {
        require(name.isNotEmpty()) { "a native module needs a non-empty name" }
    }

    /** Whether the runtime has registered it. */
    val isRegistered: Boolean
        get() = registry != null

    /** Adds a sync method. Method names must be unique within a module (sync and async counted together). */
    fun addMethod(name: String, handler: Method) = add(name, Entry(handler, isAsync = false))

    /** Adds an async method. On the JS side it is a Promise. */
    fun addAsyncMethod(name: String, handler: AsyncMethod) = add(name, Entry(handler, isAsync = true))

    private fun add(method: String, entry: Entry) {
        check(!isRegistered) { "native module \"$name\" is already registered; add \"$method\" before returning it" }
        require(method.isNotEmpty()) { "a method of native module \"$name\" needs a non-empty name" }
        require(method !in methods) { "native module \"$name\" already has a method \"$method\"" }
        methods[method] = entry
    }

    /**
     * Declares an event this module fires. Listening for an undeclared name only registers a JS
     * custom event, and firing an undeclared name natively is dropped with a warning: a misspelled
     * name shows up at both ends instead of silently never arriving.
     *
     * The name can't be an empty string and can't start with @.
     */
    fun addEvent(type: String) {
        check(!isRegistered) { "native module \"$name\" is already registered; add \"$type\" before returning it" }
        require(type.isNotEmpty() && !type.startsWith("@")) {
            "an event of native module \"$name\" needs a name that is not empty and does not start with @"
        }
        events.add(type)
    }

    /**
     * Fires an event. Can be called on any thread. JS receives it one turn later as a CustomEvent
     * whose detail is [detail]. Events fired one after another on the same thread reach JS in that
     * order. If nobody on the JS side listens to the event, nothing happens; it isn't queued.
     */
    @JvmOverloads
    fun emit(type: String, detail: Any? = null) {
        val owner = registry
        if (owner == null) {
            android.util.Log.w("Nacre", "native module \"$name\" emitted \"$type\" before it was registered; dropped")
            return
        }
        owner.emit(this, type, detail)
    }
}

/**
 * The outcome of one call to an async method. Call [resolve] or [reject] once; later calls are
 * ignored with a warning. All of them can be called on any thread.
 *
 * If it is dropped without either being called, the Promise on the JS side is rejected after the
 * garbage collector finds it, so it never hangs forever; when that happens is up to the collector.
 */
class NativeModulePromise internal constructor(internal val settlement: NativeModule.Settlement) {
    /** Resolves with a value (see the value table in NativeModule.kt). */
    @JvmOverloads
    fun resolve(value: Any? = null) = settlement.resolve(value)

    /** Rejects with an exception: a [NativeModuleException] as given, any other named after its simple class name. */
    fun reject(error: Throwable) = settlement.reject(error)

    /** Rejects with an Error of this name and message, plus a code (error.code on the JS side) if given. */
    @JvmOverloads
    fun reject(name: String, message: String, code: Int? = null) =
        settlement.reject(NativeModuleException(name, message, code))
}

/**
 * An error for JS: an Error with this name and message, plus error.code if a code is given. When
 * name is "TypeError" or "RangeError" it is an instance of that class.
 */
class NativeModuleException @JvmOverloads constructor(
    val name: String,
    message: String,
    val code: Int? = null,
) : Exception(message)
