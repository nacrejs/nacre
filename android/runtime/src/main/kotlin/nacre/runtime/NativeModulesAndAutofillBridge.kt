// Bridges for application.nativeModules (NativeModuleHub / NativeModuleCodec) and Autofill.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.view.View
import android.view.autofill.AutofillManager
import org.json.JSONObject
import java.lang.ref.PhantomReference
import java.lang.ref.ReferenceQueue
import java.lang.ref.WeakReference
import java.lang.reflect.InvocationTargetException
import java.lang.reflect.Modifier
import java.util.Base64
import java.util.WeakHashMap
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.atomic.AtomicBoolean

internal class PermissionResultHub {
    private val listeners = CopyOnWriteArrayList<NativeModuleRequestPermissionsResultListener>()

    fun add(listener: NativeModuleRequestPermissionsResultListener) {
        if (listener !in listeners) listeners.add(listener)
    }

    fun remove(listener: NativeModuleRequestPermissionsResultListener) {
        listeners.remove(listener)
    }

    fun dispatch(
        activity: Activity,
        requestCode: Int,
        permissions: Array<String>,
        grantResults: IntArray,
    ): Boolean {
        var handled = false
        for (listener in listeners) {
            if (listener.onRequestPermissionsResult(activity, requestCode, permissions, grantResults)) {
                handled = true
            }
        }
        return handled
    }

    fun clear() = listeners.clear()

    companion object {
        private val activeHubs = CopyOnWriteArrayList<PermissionResultHub>()

        fun register(hub: PermissionResultHub) {
            if (hub !in activeHubs) activeHubs.add(hub)
        }

        fun unregister(hub: PermissionResultHub) {
            activeHubs.remove(hub)
        }

        fun dispatchActive(
            activity: Activity,
            requestCode: Int,
            permissions: Array<String>,
            grantResults: IntArray,
        ): Boolean {
            var handled = false
            for (hub in activeHubs) {
                if (hub.dispatch(activity, requestCode, permissions, grantResults)) handled = true
            }
            return handled
        }
    }
}

internal object AutofillBridge {
    fun importantForAutofillCode(name: String): Int = when (name) {
        "auto" -> View.IMPORTANT_FOR_AUTOFILL_AUTO
        "yes" -> View.IMPORTANT_FOR_AUTOFILL_YES
        "no" -> View.IMPORTANT_FOR_AUTOFILL_NO
        "yesExcludeDescendants" -> View.IMPORTANT_FOR_AUTOFILL_YES_EXCLUDE_DESCENDANTS
        "noExcludeDescendants" -> View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS
        else -> throw NacreTypeError(
            "importantForAutofill has no value \"$name\"; expected one of: auto / yes / no / yesExcludeDescendants / noExcludeDescendants",
        )
    }

    fun importantForAutofillName(code: Int): String = when (code) {
        View.IMPORTANT_FOR_AUTOFILL_YES -> "yes"
        View.IMPORTANT_FOR_AUTOFILL_NO -> "no"
        View.IMPORTANT_FOR_AUTOFILL_YES_EXCLUDE_DESCENDANTS -> "yesExcludeDescendants"
        View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS -> "noExcludeDescendants"
        else -> "auto"
    }

    fun validateHints(raw: List<String>): Array<String> {
        for (h in raw) {
            if (h.isEmpty()) {
                throw NacreTypeError("autofillHints: a hint cannot be an empty string")
            }
        }
        return raw.toTypedArray()
    }
}

internal class NacreAutofillManager(activity: Activity) {
    private val ref = WeakReference(activity)

    val hostActivity: Activity?
        get() = ref.get()

    val manager: AutofillManager?
        get() = ref.get()?.getSystemService(AutofillManager::class.java)
}

internal class AutofillService {
    private val managers = WeakHashMap<Activity, NacreAutofillManager>()

    fun managerFor(activity: Activity): NacreAutofillManager =
        managers.getOrPut(activity) { NacreAutofillManager(activity) }

    fun readFlag(wrapper: NacreAutofillManager, prop: String): Boolean {
        val m = wrapper.manager ?: return false
        return when (prop) {
            "isEnabled" -> m.isEnabled
            "hasEnabledAutofillServices" -> m.hasEnabledAutofillServices()
            "isAutofillSupported" -> m.isAutofillSupported
            else -> false
        }
    }

    fun commit(wrapper: NacreAutofillManager) {
        val act = wrapper.hostActivity
        if (act == null || act.isDestroyed || act.isFinishing) {
            throw NacreInvalidStateError("Failed to execute 'commit' on 'AutofillManager': the activity has been destroyed")
        }
        wrapper.manager?.commit()
    }

    fun cancel(wrapper: NacreAutofillManager) {
        val act = wrapper.hostActivity
        if (act == null || act.isDestroyed || act.isFinishing) {
            throw NacreInvalidStateError("Failed to execute 'cancel' on 'AutofillManager': the activity has been destroyed")
        }
        wrapper.manager?.cancel()
    }

    fun requestAutofill(wrapper: NacreAutofillManager, view: View) {
        val act = wrapper.hostActivity
        if (act == null || act.isDestroyed || act.isFinishing) {
            throw NacreInvalidStateError("Failed to execute 'requestAutofill' on 'AutofillManager': the activity has been destroyed")
        }
        if (!view.isAttachedToWindow || view.context !== act) {
            throw NacreInvalidStateError("Failed to execute 'requestAutofill' on 'AutofillManager': the view is not attached to this activity")
        }
        wrapper.manager?.requestAutofill(view)
    }
}

internal class NacreInvalidStateError(message: String) : RuntimeException(message)

internal class NativeModuleHub

internal object NativeModuleCodec {
    private const val MAX_DEPTH = 256

    class NotPlainData(message: String) : Exception(message)

    fun describe(module: NativeModule): String {
        val sync = module.methods.filterValues { !it.isAsync }.keys.sorted()
        val async = module.methods.filterValues { it.isAsync }.keys.sorted()
        return "{\"sync\":${quoteList(sync)},\"async\":${quoteList(async)},\"events\":${quoteList(module.events.sorted())}}"
    }

    fun quoteList(names: List<String>): String =
        names.joinToString(",", "[", "]") { JSONObject.quote(it) }

    private fun describePath(path: List<Any>): String {
        if (path.isEmpty()) return "the value itself"
        val text = StringBuilder()
        for (step in path) {
            when {
                step is Int -> text.append('[').append(step).append(']')
                text.isEmpty() -> text.append(step)
                else -> text.append('.').append(step)
            }
        }
        return text.toString()
    }

    private fun pathJson(path: List<Any>): String =
        path.joinToString(",", "[", "]") { if (it is String) JSONObject.quote(it) else it.toString() }

    private fun hasLoneSurrogate(text: String): Boolean {
        var i = 0
        while (i < text.length) {
            val c = text[i]
            if (Character.isHighSurrogate(c)) {
                if (i + 1 >= text.length || !Character.isLowSurrogate(text[i + 1])) return true
                i += 2
                continue
            }
            if (Character.isLowSurrogate(c)) return true
            i++
        }
        return false
    }

    fun outgoing(given: Any?, path: ArrayList<Any>, bytes: StringBuilder): String {
        if (path.size > MAX_DEPTH) {
            throw NotPlainData("nested more than $MAX_DEPTH levels deep")
        }
        return when (given) {
            null, Unit -> "null"
            is Boolean -> given.toString()
            is String -> {
                if (hasLoneSurrogate(given)) {
                    throw NotPlainData("a string with an unpaired surrogate at ${describePath(path)}")
                }
                JSONObject.quote(given)
            }
            is Double, is Float, is Int, is Long -> {
                val number = (given as Number).toDouble()
                if (!number.isFinite()) {
                    throw NotPlainData("a number that is not finite at ${describePath(path)}")
                }
                number.toString()
            }
            is ByteArray -> {
                if (bytes.isNotEmpty()) bytes.append(',')
                bytes.append('[').append(pathJson(path)).append(',')
                    .append(JSONObject.quote(Base64.getEncoder().encodeToString(given))).append(']')
                "null"
            }
            is List<*> -> {
                val out = StringBuilder("[")
                for (i in given.indices) {
                    if (i > 0) out.append(',')
                    path.add(i)
                    out.append(outgoing(given[i], path, bytes))
                    path.removeAt(path.size - 1)
                }
                out.append(']').toString()
            }
            is Map<*, *> -> {
                val out = StringBuilder("{")
                var first = true
                for ((key, item) in given) {
                    if (key !is String) {
                        throw NotPlainData(
                            "a map key that is not a string (${key?.javaClass?.name ?: "null"}) at ${describePath(path)}",
                        )
                    }
                    if (hasLoneSurrogate(key)) {
                        throw NotPlainData("a map key with an unpaired surrogate at ${describePath(path)}")
                    }
                    if (!first) out.append(',')
                    first = false
                    path.add(key)
                    out.append(JSONObject.quote(key)).append(':').append(outgoing(item, path, bytes))
                    path.removeAt(path.size - 1)
                }
                out.append('}').toString()
            }
            else -> throw NotPlainData("${given.javaClass.name} at ${describePath(path)}")
        }
    }

    fun success(result: Any?, label: String): String {
        val bytes = StringBuilder()
        val tree = try {
            outgoing(result, ArrayList(), bytes)
        } catch (e: NotPlainData) {
            return failure(
                "TypeError",
                "$label returned a value that cannot be passed to JavaScript: ${e.message}. " +
                    "Only null, booleans, numbers, strings, lists, maps with string keys and ByteArray can cross",
            )
        }
        return if (bytes.isEmpty()) "{\"ok\":true,\"value\":$tree}"
        else "{\"ok\":true,\"value\":$tree,\"bytes\":[$bytes]}"
    }

    fun failure(error: Throwable): String {
        if (error is NativeModuleException) return failure(error.name, error.message ?: "", error.code)
        if (error is OutOfMemoryError) return failure("RangeError", outOfMemoryText(error))
        return failure(error.javaClass.simpleName.ifEmpty { "Error" }, error.message ?: "")
    }

    fun failure(name: String, message: String, code: Int? = null): String {
        val text = StringBuilder("{\"ok\":false,\"error\":{\"name\":")
            .append(JSONObject.quote(name.ifEmpty { "Error" }))
            .append(",\"message\":").append(JSONObject.quote(if (hasLoneSurrogate(message)) "" else message))
        if (code != null) text.append(",\"code\":").append(code)
        return text.append("}}").toString()
    }

    fun incoming(tree: Any?, bytes: Any?): List<Any?> {
        val rawList = tree as? List<*> ?: return emptyList()
        val arguments = rawList.toMutableList()
        if (bytes is List<*>) {
            for (entry in bytes) {
                if (entry !is List<*> || entry.size != 2) continue
                val path = entry[0] as? List<*> ?: continue
                val text = entry[1] as? String ?: continue
                val decoded = try {
                    Base64.getDecoder().decode(text)
                } catch (_: IllegalArgumentException) {
                    continue
                }
                place(arguments, path, decoded)
            }
        }
        return arguments
    }

    @Suppress("UNCHECKED_CAST")
    private fun place(root: MutableList<Any?>, path: List<*>, data: ByteArray) {
        if (path.isEmpty()) return
        var node: Any? = root
        for (i in 0 until path.size - 1) {
            val step = path[i]
            node = when {
                node is List<*> && step is Double -> node.getOrNull(step.toInt())
                node is Map<*, *> && step is String -> node[step]
                else -> return
            }
        }
        val last = path.last()
        if (node is MutableList<*> && last is Double) {
            val index = last.toInt()
            if (index in node.indices) (node as MutableList<Any?>)[index] = data
        } else if (node is MutableMap<*, *> && last is String && node.containsKey(last)) {
            (node as MutableMap<String, Any?>)[last] = data
        }
    }

    fun invokeSyncForTest(module: NativeModule, method: String, tree: Any?, bytes: Any?): String {
        val entry = module.methods[method]
            ?: return failure("TypeError", "native module \"${module.name}\" has no method \"$method\"")
        return try {
            val res = (entry.handler as NativeModule.Method).invoke(incoming(tree, bytes))
            success(res, "native module \"${module.name}\" method \"$method\"")
        } catch (t: Throwable) {
            failure(t)
        }
    }
}

internal class NativeModulesService(
    private val app: Application,
    private val settle: Settle,
    private val emitter: NativeBridge.Emitter,
) : NativeModule.Registry {

    private val hub = NativeModuleHub()
    private val modules = LinkedHashMap<String, NativeModule>()
    private var loaded = false
    private var current: WeakReference<Activity>? = null

    private val activityCallbacks = object : Application.ActivityLifecycleCallbacks {
        override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {
            if (activity is NacreActivity && current?.get() == null) current = WeakReference(activity)
        }

        override fun onActivityResumed(activity: Activity) {
            if (activity is NacreActivity) current = WeakReference(activity)
        }

        override fun onActivityDestroyed(activity: Activity) {
            if (current?.get() === activity) current = null
        }

        override fun onActivityStarted(activity: Activity) {}
        override fun onActivityPaused(activity: Activity) {}
        override fun onActivityStopped(activity: Activity) {}
        override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
    }

    private val permissionHub = PermissionResultHub()
    private val context = NativeModuleContext(
        application = app,
        activity = { current?.get() },
        addPermissionsListener = { permissionHub.add(it) },
        removePermissionsListener = { permissionHub.remove(it) },
    )
    private val dropped = ReferenceQueue<NativeModulePromise>()
    private val pending: MutableSet<PromiseReference> = ConcurrentHashMap.newKeySet()

    private class PromiseReference(promise: NativeModulePromise, queue: ReferenceQueue<NativeModulePromise>) :
        PhantomReference<NativeModulePromise>(promise, queue) {
        lateinit var settlement: Settlement
    }

    private val watcher = Thread({
        try {
            while (true) {
                val reference = dropped.remove() as PromiseReference
                pending.remove(reference)
                reference.settlement.dropped()
            }
        } catch (_: InterruptedException) {
        }
    }, "Nacre native module promises").apply {
        isDaemon = true
        start()
    }

    init {
        PermissionResultHub.register(permissionHub)
        try {
            app.registerActivityLifecycleCallbacks(activityCallbacks)
        } catch (_: RuntimeException) {
            // Non-Robolectric JVM unit test stub application
        }
    }

    fun close() {
        PermissionResultHub.unregister(permissionHub)
        permissionHub.clear()
        try {
            app.unregisterActivityLifecycleCallbacks(activityCallbacks)
        } catch (_: RuntimeException) {
        }
        watcher.interrupt()
    }

    private fun warn(text: String, error: Throwable? = null) {
        Log.w("Nacre", "native module warning: $text", error)
    }

    private fun ensureLoaded() {
        if (loaded) return
        loaded = true
        loadProviders()
    }

    private fun loadProviders() {
        val info = try {
            if (Build.VERSION.SDK_INT >= 33) {
                app.packageManager.getApplicationInfo(
                    app.packageName,
                    PackageManager.ApplicationInfoFlags.of(PackageManager.GET_META_DATA.toLong()),
                )
            } else {
                @Suppress("DEPRECATION")
                app.packageManager.getApplicationInfo(app.packageName, PackageManager.GET_META_DATA)
            }
        } catch (e: PackageManager.NameNotFoundException) {
            warn("could not read the app's manifest; no native modules", e)
            return
        }
        val meta = info.metaData ?: return
        for (key in meta.keySet().sorted()) {
            @Suppress("DEPRECATION")
            if (meta.get(key) != PROVIDER_VALUE) continue
            val cls = try {
                Class.forName(key, true, app.classLoader)
            } catch (e: Throwable) {
                warn("could not load the native module provider class $key; skipped", e)
                continue
            }
            if (!NativeModuleProvider::class.java.isAssignableFrom(cls)) {
                warn("$key is named as a native module provider but does not implement nacre.runtime.NativeModuleProvider; skipped")
                continue
            }
            val provider = try {
                providerInstance(cls)
            } catch (e: InvocationTargetException) {
                warn("the constructor of the native module provider $key threw; skipped", e.cause ?: e)
                continue
            } catch (e: Throwable) {
                warn("could not create the native module provider $key; skipped", e)
                continue
            }
            val given = try {
                provider.nativeModules(context)
            } catch (e: Throwable) {
                warn("$key.nativeModules threw; its modules were not registered", e)
                continue
            }
            for (module in given) register(module)
        }
    }

    private fun providerInstance(cls: Class<*>): NativeModuleProvider {
        val single = try {
            cls.getField("INSTANCE").takeIf { Modifier.isStatic(it.modifiers) }?.get(null)
        } catch (_: NoSuchFieldException) {
            null
        }
        if (single is NativeModuleProvider) return single
        return cls.getDeclaredConstructor().newInstance() as NativeModuleProvider
    }

    private fun register(module: NativeModule) {
        if (module.isRegistered) {
            warn("native module \"${module.name}\" was handed in twice; the second time was ignored")
            return
        }
        if (module.name in modules) {
            warn("a module named \"${module.name}\" is already registered; the second one was not registered")
            return
        }
        modules[module.name] = module
        module.registry = this
    }

    fun getHub(): NativeModuleHub {
        ensureLoaded()
        return hub
    }

    fun call(name: String, args: List<*>): String? {
        ensureLoaded()
        return when (name) {
            "names" -> NativeModuleCodec.quoteList(modules.keys.sorted())
            "describe" -> modules[args.getOrNull(0) as? String]?.let(NativeModuleCodec::describe) ?: "null"
            "call" -> invokeSync(args)
            "listen" -> {
                val module = modules[args.getOrNull(0) as? String]
                val type = args.getOrNull(1) as? String
                if (module != null && type != null && type in module.events) {
                    if (args.getOrNull(2) == true) module.listened.add(type) else module.listened.remove(type)
                }
                "null"
            }
            else -> null
        }
    }

    fun callAsync(args: List<*>, callId: Int) {
        ensureLoaded()
        val moduleName = args.getOrNull(0) as? String ?: ""
        val methodName = args.getOrNull(1) as? String ?: ""
        val label = "native module \"$moduleName\" method \"$methodName\""
        val settlement = Settlement(callId, label)
        val entry = findMethod(moduleName, methodName, wantAsync = true) { settlement.fail(it) } ?: return
        val promise = NativeModulePromise(settlement)
        val reference = PromiseReference(promise, dropped)
        reference.settlement = settlement
        settlement.reference = reference
        pending.add(reference)
        try {
            (entry.handler as NativeModule.AsyncMethod).invoke(
                NativeModuleCodec.incoming(args.getOrNull(2), args.getOrNull(3)),
                promise,
            )
        } catch (e: Throwable) {
            if (e !is NativeModuleException) warn("$label threw", e)
            settlement.fail(NativeModuleCodec.failure(e))
        }
    }

    private inline fun findMethod(
        moduleName: String,
        methodName: String,
        wantAsync: Boolean,
        fail: (String) -> Unit,
    ): NativeModule.Entry? {
        val module = modules[moduleName]
        if (module == null) {
            fail(NativeModuleCodec.failure("TypeError", "no native module named \"$moduleName\""))
            return null
        }
        val entry = module.methods[methodName]
        if (entry == null) {
            fail(NativeModuleCodec.failure("TypeError", "native module \"$moduleName\" has no method \"$methodName\""))
            return null
        }
        if (entry.isAsync != wantAsync) {
            val (kind, use) = if (entry.isAsync) "an async" to "callAsync()" else "a sync" to "call()"
            fail(NativeModuleCodec.failure("TypeError", "\"$methodName\" is $kind method of native module \"$moduleName\"; use $use instead"))
            return null
        }
        return entry
    }

    private fun invokeSync(args: List<*>): String {
        val moduleName = args.getOrNull(0) as? String ?: ""
        val methodName = args.getOrNull(1) as? String ?: ""
        var failed: String? = null
        val entry = findMethod(moduleName, methodName, wantAsync = false) { failed = it } ?: return failed!!
        val label = "native module \"$moduleName\" method \"$methodName\""
        val result = try {
            (entry.handler as NativeModule.Method).invoke(NativeModuleCodec.incoming(args.getOrNull(2), args.getOrNull(3)))
        } catch (e: Throwable) {
            if (e !is NativeModuleException) warn("$label threw", e)
            return NativeModuleCodec.failure(e)
        }
        return NativeModuleCodec.success(result, label)
    }

    override fun emit(module: NativeModule, type: String, detail: Any?) {
        if (type !in module.events) {
            warn("native module \"${module.name}\" emitted \"$type\", which it did not declare with addEvent; dropped")
            return
        }
        if (type !in module.listened) return
        val bytes = StringBuilder()
        val tree = try {
            NativeModuleCodec.outgoing(detail, ArrayList(), bytes)
        } catch (e: NativeModuleCodec.NotPlainData) {
            warn("native module \"${module.name}\" emitted \"$type\" with a detail that cannot be passed to JavaScript (${e.message}); dropped")
            return
        }
        val inner = StringBuilder("{\"module\":").append(JSONObject.quote(module.name))
            .append(",\"type\":").append(JSONObject.quote(type))
            .append(",\"detail\":").append(tree)
        if (bytes.isNotEmpty()) inner.append(",\"bytes\":[").append(bytes).append(']')
        inner.append('}')
        emitter.json(app, EVENT, "{\"detail\":$inner}", "CustomEvent")
    }

    inner class Settlement(private val callId: Int, val label: String) : NativeModule.Settlement {
        private val settled = AtomicBoolean(false)
        @Volatile
        var reference: PhantomReference<NativeModulePromise>? = null

        private fun claim(what: String): Boolean {
            if (settled.compareAndSet(false, true)) {
                release()
                return true
            }
            warn("$label: $what was called after the call had already been settled; ignored")
            return false
        }

        private fun release() {
            reference?.let { pending.remove(it); it.clear() }
            reference = null
        }

        override fun resolve(value: Any?) {
            if (!claim("resolve")) return
            if (value is ByteArray && value.isNotEmpty()) {
                settle.bytes(callId, value.copyOf())
                return
            }
            settle.json(callId, NativeModuleCodec.success(value, label))
        }

        override fun reject(error: Throwable) {
            if (!claim("reject")) return
            settle.json(callId, NativeModuleCodec.failure(error))
        }

        fun fail(envelope: String) {
            if (!settled.compareAndSet(false, true)) return
            release()
            settle.json(callId, envelope)
        }

        fun dropped() {
            if (!settled.compareAndSet(false, true)) return
            warn("$label dropped its promise without calling resolve or reject; the promise was rejected")
            settle.json(callId, NativeModuleCodec.failure("Error", "$label finished without calling resolve or reject"))
        }
    }

    companion object {
        const val PROVIDER_VALUE = "nacre.module.provider"
        private const val EVENT = "@nativemodule"
    }
}
