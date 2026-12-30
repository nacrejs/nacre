// Public extension interface for official Android capability packages (such as barcode scanning).
//
// Third-party app libraries should use NativeModule.kt (application.nativeModules) instead. This
// file lets a capability AAR expose native classes (including View subclasses), enum tables, async
// calls, events, and built-in JS parts that run before the engine seals the global environment.
//
// Registration in the capability library's AndroidManifest.xml:
//
//     <application>
//         <meta-data android:name="nacre.barcode.BarcodeExtensionProvider"
//                    android:value="nacre.extension.provider" />
//     </application>
//
// Providers are discovered at runtime initialization, sorted by class name, and must not perform
// heavy SDK setup or hardware/permission initialization during register().
package nacre.runtime

import android.app.Application
import android.content.pm.PackageManager
import android.os.Build
import android.util.Log
import java.lang.reflect.Modifier

/** Thrown by a capability extension when an argument or invocation has an invalid JS type. */
class NacreExtensionTypeError(message: String) : RuntimeException(message)

/**
 * Thrown by a capability extension when an enum property write receives an unrecognized string.
 * JS logs a warning and leaves the property unchanged.
 */
class NacreExtensionWarning(message: String) : RuntimeException(message)

/** String <-> native value table shared between Kotlin and JS built-in extension scripts. */
class NacreEnumTable<T>(vararg entries: Pair<String, T>) {
    private val entries = entries.toList()

    val choices: String get() = entries.joinToString(" / ") { it.first }
    val names: List<String> get() = entries.map { it.first }

    fun name(value: T): String? = entries.firstOrNull { it.second == value }?.first

    fun forProperty(what: String, given: Any?): T =
        (entries.firstOrNull { it.first == given } ?: throw NacreExtensionWarning(message(what, given))).second

    fun forArgument(what: String, given: Any?): T =
        (entries.firstOrNull { it.first == given } ?: throw NacreExtensionTypeError(message(what, given))).second

    fun message(what: String, given: Any?): String {
        val shown = when (given) {
            is String -> "\"$given\""
            null -> "undefined"
            else -> given.toString()
        }
        return "$what has no value $shown; expected one of: $choices"
    }

    internal fun toInternalPairs(): Array<Pair<String, Any?>> =
        entries.map { it.first to (it.second as Any?) }.toTypedArray()
}

/** Async settlement channel passed to extension domains. */
interface NacreExtensionSettle {
    fun json(callId: Int, json: String)
    fun bytes(callId: Int, data: ByteArray)
    fun obj(callId: Int, value: Any)
    fun reject(callId: Int, name: String, message: String)
}

/** Event emitter passed to extension domains. */
interface NacreExtensionEmitter {
    fun plain(target: Any, type: String)
    fun json(target: Any, type: String, json: String, eventClass: String)
    fun obj(target: Any, type: String, payload: Any, eventClass: String)
    fun plainNow(target: Any, type: String)
    fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean): Boolean
}

/** Runtime context passed to each [NacreExtensionDomain]. */
class NacreExtensionHost internal constructor(
    val app: Application,
    val settle: NacreExtensionSettle,
    val emitter: NacreExtensionEmitter,
)

/**
 * Base class for capability domains registered through [NacreExtensionProvider].
 * Unrecognized classes or members must return `null` / `false` / [NOT_MINE].
 */
abstract class NacreExtensionDomain(protected val host: NacreExtensionHost) {
    abstract val classes: Map<Class<*>, String>
    open val enums: Map<String, NacreEnumTable<*>> = emptyMap()

    open fun construct(className: String, args: List<*>, objects: List<Any?>): Any? = null
    open fun read(target: Any, name: String): String? = null
    open fun write(target: Any, name: String, value: Any?): Boolean = false
    open fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? = null
    open fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? = NOT_MINE
    open fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean = false
    open fun subscribe(target: Any, type: String, on: Boolean): Boolean = false
    open fun classObject(className: String, name: String): Any? = NOT_MINE
    open fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? = null
    open fun classCallObject(className: String, name: String, args: List<*>, objects: List<Any?>): Any? = NOT_MINE
    open fun close() {}

    companion object {
        val NOT_MINE = Any()
    }
}

/** Collects extension domains and JS built-in part asset paths during runtime startup. */
class NacreExtensionRegistry internal constructor() {
    internal val domainFactories = ArrayList<(NacreExtensionHost) -> NacreExtensionDomain>()
    internal val builtinParts = ArrayList<String>()

    fun addDomain(factory: (NacreExtensionHost) -> NacreExtensionDomain) {
        domainFactories.add(factory)
    }

    fun addBuiltinPart(assetPath: String) {
        require(assetPath.isNotBlank()) { "extension builtin part asset path must not be blank" }
        if (assetPath !in builtinParts) builtinParts.add(assetPath)
    }
}

/** Implemented by capability packages and declared in AndroidManifest `<meta-data android:value="nacre.extension.provider" />`. */
fun interface NacreExtensionProvider {
    fun register(registry: NacreExtensionRegistry)
}

internal class LoadedExtensions(
    val domainFactories: List<(DomainHost) -> Domain>,
    val builtinParts: List<String>,
)

private inline fun <T> withExtensionErrors(block: () -> T): T = try {
    block()
} catch (e: NacreExtensionTypeError) {
    throw NacreTypeError(e.message ?: "TypeError")
} catch (e: NacreExtensionWarning) {
    throw NacreWarning(e.message ?: "")
}

internal class ExtensionDomainAdapter(
    host: DomainHost,
    factory: (NacreExtensionHost) -> NacreExtensionDomain,
) : Domain(host) {

    private val extHost = NacreExtensionHost(
        host.app,
        object : NacreExtensionSettle {
            override fun json(callId: Int, json: String) = host.settle.json(callId, json)
            override fun bytes(callId: Int, data: ByteArray) = host.settle.bytes(callId, data)
            override fun obj(callId: Int, value: Any) = host.settle.obj(callId, value)
            override fun reject(callId: Int, name: String, message: String) = host.settle.reject(callId, name, message)
        },
        object : NacreExtensionEmitter {
            override fun plain(target: Any, type: String) = host.emitter.plain(target, type)
            override fun json(target: Any, type: String, json: String, eventClass: String) =
                host.emitter.json(target, type, json, eventClass)
            override fun obj(target: Any, type: String, payload: Any, eventClass: String) =
                host.emitter.obj(target, type, payload, eventClass)
            override fun plainNow(target: Any, type: String) = host.emitter.plainNow(target, type)
            override fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean) =
                host.emitter.jsonNow(target, type, json, eventClass, cancelable)
        },
    )

    private val delegate: NacreExtensionDomain = factory(extHost)

    override val classes: Map<Class<*>, String> get() = delegate.classes

    override val enums: Map<String, EnumTable<*>> =
        delegate.enums.mapValues { (_, table) -> EnumTable(*table.toInternalPairs()) }

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? =
        withExtensionErrors { delegate.construct(className, args, objects) }

    override fun read(target: Any, name: String): String? =
        withExtensionErrors { delegate.read(target, name) }

    override fun write(target: Any, name: String, value: Any?): Boolean =
        withExtensionErrors { delegate.write(target, name, value) }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? =
        withExtensionErrors { delegate.call(target, name, args, objects) }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        val result = withExtensionErrors { delegate.callObject(target, name, args, objects) }
        return if (result === NacreExtensionDomain.NOT_MINE) NOT_MINE else result
    }

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean =
        withExtensionErrors { delegate.callAsync(target, name, args, objects, callId) }

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean =
        withExtensionErrors { delegate.subscribe(target, type, on) }

    override fun classObject(className: String, name: String): Any? {
        val result = withExtensionErrors { delegate.classObject(className, name) }
        return if (result === NacreExtensionDomain.NOT_MINE) NOT_MINE else result
    }

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? =
        withExtensionErrors { delegate.classCall(className, name, args, objects) }

    override fun classCallObject(className: String, name: String, args: List<*>, objects: List<Any?>): Any? {
        val result = withExtensionErrors { delegate.classCallObject(className, name, args, objects) }
        return if (result === NacreExtensionDomain.NOT_MINE) NOT_MINE else result
    }

    override fun close() = delegate.close()
}

private const val EXTENSION_PROVIDER_VALUE = "nacre.extension.provider"

internal object NacreExtensions {
    fun resolveForRuntime(app: Application): LoadedExtensions = loadExtensions(app)
}

internal fun loadExtensions(app: Application): LoadedExtensions {
    val registry = NacreExtensionRegistry()
    val info = try {
        if (Build.VERSION.SDK_INT >= 33) {
            app.packageManager.getApplicationInfo(
                app.packageName, PackageManager.ApplicationInfoFlags.of(PackageManager.GET_META_DATA.toLong()))
        } else {
            @Suppress("DEPRECATION")
            app.packageManager.getApplicationInfo(app.packageName, PackageManager.GET_META_DATA)
        }
    } catch (e: PackageManager.NameNotFoundException) {
        Log.w("Nacre", "extension warning: could not read app manifest metadata", e)
        return LoadedExtensions(emptyList(), emptyList())
    }
    val meta = info.metaData ?: return LoadedExtensions(emptyList(), emptyList())
    for (key in meta.keySet().sorted()) {
        @Suppress("DEPRECATION")
        if (meta.get(key) != EXTENSION_PROVIDER_VALUE) continue
        val cls = try {
            Class.forName(key, true, app.classLoader)
        } catch (e: Throwable) {
            Log.w("Nacre", "extension warning: could not load extension provider $key; skipped", e)
            continue
        }
        if (!NacreExtensionProvider::class.java.isAssignableFrom(cls)) {
            Log.w("Nacre", "extension warning: $key does not implement NacreExtensionProvider; skipped")
            continue
        }
        val provider = try {
            val single = try {
                cls.getField("INSTANCE").takeIf { Modifier.isStatic(it.modifiers) }?.get(null)
            } catch (_: NoSuchFieldException) {
                null
            }
            (single as? NacreExtensionProvider) ?: (cls.getDeclaredConstructor().newInstance() as NacreExtensionProvider)
        } catch (e: Throwable) {
            Log.w("Nacre", "extension warning: could not instantiate extension provider $key; skipped", e)
            continue
        }
        provider.register(registry)
    }
    val factories: List<(DomainHost) -> Domain> = registry.domainFactories.map { extFactory ->
        { host: DomainHost -> ExtensionDomainAdapter(host, extFactory) }
    }
    return LoadedExtensions(factories, registry.builtinParts.toList())
}
