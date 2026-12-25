// How one group of classes is handled on the native side (a "domain"). Modeled on iOS's
// NacreRegisterDomain: one file per group of classes, registered with one line in the list in
// Domains.kt; NativeBridge only asks each in turn "is this yours", and knows nothing about any
// specific class. So groups of classes can be bound separately and in parallel without touching
// each other's files.
//
// A domain only handles its own classes and members; anything it does not recognize is returned as
// "not mine" (null / false / NOT_MINE), and NativeBridge asks the next one.
package nacre.runtime

import android.app.Application

// What the runtime provides to domains
internal class DomainHost(
    // The App itself (the process-level context: assets, resources, contentResolver, package info).
    // The runtime lives and dies with the App; activities come and go and there may be several at
    // once: for activity-level things use the member's own object (target)
    val app: Application,
    // Settling async calls (callable from any thread; the implementation moves it to the main
    // thread)
    val settle: Settle,
    // Where events go out (dispatched on the next turn)
    val emitter: NativeBridge.Emitter,
    // Called after queuing any JS trimmemory event when the system signals memory pressure
    val onMemoryPressure: () -> Unit = {},
)

internal abstract class Domain(protected val host: DomainHost) {

    // The Java classes this group handles -> JS class names. This decides two things:
    //   which objects it is asked about: objects that are instances of one of these classes
    //   (isInstance); which JS class name is used to build the wrapper when an object is handed to
    //   the engine: the closest class across all domains (deepest in the inheritance hierarchy).
    // The JS class name is the name registered by defineNativeClass on the JS side; the two must
    // match
    abstract val classes: Map<Class<*>, String>

    // Enum tables to hand to JS: table name -> table. JS fetches the names once at startup, and
    // misspelled names are caught on the spot in JS (see enumProperty in 01-bridge.js). Table names
    // must be unique across all domains
    open val enums: Map<String, EnumTable<*>> = emptyMap()

    // new on a JS class (className is the JS class name; only asked when it is a name in this
    // group's classes). objects are the native objects among the arguments, aligned with args by
    // index (positions that are not objects are null). Returns the created object; throws
    // NacreTypeError when it cannot be created
    open fun construct(className: String, args: List<*>, objects: List<Any?>): Any? = null

    // Reads a property and returns JSON text. Returns null when it is not a member of this group
    open fun read(target: Any, name: String): String? = null

    // Writes a property. value is the decoded value (null, Boolean, Double, String, List, Map).
    // Returns true if handled; throws NacreTypeError when the value is wrong
    open fun write(target: Any, name: String, value: Any?): Boolean = false

    // Calls a method (whose return value is not a native object) and returns JSON text ("null" when
    // there is no return value). Returns null when it is not this group's
    open fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? = null

    // Calls a method (that returns a native object, possibly null). Returns NOT_MINE when it is not
    // this group's
    open fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? = NOT_MINE

    // Methods that return a Promise. Returns true if handled; the result is settled with
    // host.settle
    open fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean = false

    // The listeners for an event type went from none to some (on = true) or from some to none. Only
    // handled when native really sends this event; returns true if handled. An unknown name is JS's
    // own custom event; just return false
    open fun subscribe(target: Any, type: String, on: Boolean): Boolean = false

    // Class-level object property (no instance; located by class name). Returns NOT_MINE when it is
    // not this group's
    open fun classObject(className: String, name: String): Any? = NOT_MINE

    // Class-level method (whose return value is not a native object), returns JSON text. Returns
    // null when it is not this group's
    open fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? = null

    // Class-level method (that returns a native object, possibly null). Returns NOT_MINE when it is
    // not this group's
    open fun classCallObject(className: String, name: String, args: List<*>, objects: List<Any?>): Any? = NOT_MINE

    // When the runtime shuts down
    open fun close() {}

    companion object {
        // "Not mine". null is a valid result for the methods that return objects, so a separate
        // marker is used
        val NOT_MINE = Any()
    }
}
