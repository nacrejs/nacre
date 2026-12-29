// Kotlin helpers and lazy event coordinators for SharedPreferences, ClipboardManager, Toast, and Permissions.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Context
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PersistableBundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import org.json.JSONArray
import org.json.JSONObject
import java.util.WeakHashMap
import java.util.concurrent.atomic.AtomicInteger

internal class StorageCoordinator(
    private val emitter: NativeBridge.Emitter,
    val target: Any,
    private val registerListener: () -> Boolean,
    private val unregisterListener: () -> Unit,
) {
    private var subscribed = false
    private var registered = false

    fun subscribe(type: String, on: Boolean): Boolean {
        if (type != "change") return false
        subscribed = on
        if (on && !registered) {
            registered = registerListener()
        } else if (!on && registered) {
            registered = false
            unregisterListener()
        }
        return true
    }

    fun onChanged(key: String?) {
        if (!subscribed) return
        val json = JSONObject().put("key", key ?: JSONObject.NULL).toString()
        emitter.json(target, "change", json, "SharedPreferencesChangeEvent")
    }

    fun close() {
        subscribed = false
        if (registered) {
            registered = false
            unregisterListener()
        }
    }
}

internal class StorageBridge(
    app: Application,
    emitter: NativeBridge.Emitter,
) {
    val prefs: SharedPreferences by lazy { app.getSharedPreferences(FILE, Context.MODE_PRIVATE) }
    private val listener = SharedPreferences.OnSharedPreferenceChangeListener { _, key ->
        coordinator.onChanged(key)
    }
    private val coordinatorDelegate = lazy {
        StorageCoordinator(
            emitter = emitter,
            target = prefs,
            registerListener = {
                prefs.registerOnSharedPreferenceChangeListener(listener)
                true
            },
            unregisterListener = {
                prefs.unregisterOnSharedPreferenceChangeListener(listener)
            },
        )
    }
    private val coordinator: StorageCoordinator by coordinatorDelegate

    fun subscribe(type: String, on: Boolean): Boolean = coordinator.subscribe(type, on)
    fun close() {
        if (coordinatorDelegate.isInitialized()) coordinatorDelegate.value.close()
    }

    fun get(key: String): String? = try {
        prefs.getString(key, null)
    } catch (_: ClassCastException) {
        prefs.all[key]?.let { JSONObject.wrap(it)?.toString() }
    }

    fun set(key: String, json: String) {
        prefs.edit().putString(key, json).apply()
    }

    fun remove(key: String) {
        prefs.edit().remove(key).apply()
    }

    fun has(key: String): Boolean = prefs.contains(key)

    fun keysJson(): String = JSONArray(prefs.all.keys).toString()

    fun clear() {
        prefs.edit().clear().apply()
    }

    companion object {
        const val FILE = "nacre"
    }
}

internal class ClipboardCoordinator(
    private val emitter: NativeBridge.Emitter,
    val target: Any,
    private val registerListener: () -> Boolean,
    private val unregisterListener: () -> Unit,
) {
    private var subscribed = false
    private var registered = false

    fun subscribe(type: String, on: Boolean): Boolean {
        if (type != "primaryclipchange") return false
        subscribed = on
        if (on && !registered) {
            registered = registerListener()
        } else if (!on && registered) {
            registered = false
            unregisterListener()
        }
        return true
    }

    fun onPrimaryClipChanged() {
        if (subscribed) emitter.plain(target, "primaryclipchange")
    }

    fun close() {
        subscribed = false
        if (registered) {
            registered = false
            unregisterListener()
        }
    }
}

internal class ClipboardBridge(
    app: Application,
    emitter: NativeBridge.Emitter,
) {
    val manager: ClipboardManager by lazy { app.getSystemService(ClipboardManager::class.java) }
    private val listener = ClipboardManager.OnPrimaryClipChangedListener {
        coordinator.onPrimaryClipChanged()
    }
    private val coordinatorDelegate = lazy {
        ClipboardCoordinator(
            emitter = emitter,
            target = manager,
            registerListener = {
                manager.addPrimaryClipChangedListener(listener)
                true
            },
            unregisterListener = {
                manager.removePrimaryClipChangedListener(listener)
            },
        )
    }
    private val coordinator: ClipboardCoordinator by coordinatorDelegate

    fun subscribe(type: String, on: Boolean): Boolean = coordinator.subscribe(type, on)
    fun close() {
        if (coordinatorDelegate.isInitialized()) coordinatorDelegate.value.close()
    }

    fun primaryClipJson(): String? = manager.primaryClip?.let { clipJson(it).toString() }

    fun primaryClipDescriptionJson(): String? =
        manager.primaryClipDescription?.let { descriptionJson(it).toString() }

    fun setPrimaryClipJson(json: String?) {
        if (json == null) {
            manager.clearPrimaryClip()
            return
        }
        manager.setPrimaryClip(clipOfJson(json))
    }

    companion object {
        private const val EXTRA_IS_SENSITIVE = "android.content.extra.IS_SENSITIVE"
        private const val EXTRA_IS_REMOTE_DEVICE = "android.content.extra.IS_REMOTE_DEVICE"

        fun descriptionJson(d: ClipDescription): JSONObject {
            val types = JSONArray()
            for (i in 0 until d.mimeTypeCount) types.put(d.getMimeType(i))
            val extras = d.extras
            val timestamp = d.timestamp
            return JSONObject()
                .put("label", d.label?.toString() ?: JSONObject.NULL)
                .put("mimeTypes", types)
                .put("timestamp", if (timestamp > 0) timestamp else JSONObject.NULL)
                .put("isStyledText", if (Build.VERSION.SDK_INT >= 31) d.isStyledText else JSONObject.NULL)
                .put("isSensitive", extras?.getBoolean(EXTRA_IS_SENSITIVE, false) ?: false)
                .put("isRemoteDevice", extras?.getBoolean(EXTRA_IS_REMOTE_DEVICE, false) ?: false)
        }

        fun clipJson(clip: ClipData): JSONObject {
            val items = JSONArray()
            for (i in 0 until clip.itemCount) {
                val item = clip.getItemAt(i)
                items.put(
                    JSONObject()
                        .put("text", item.text?.toString() ?: JSONObject.NULL)
                        .put("htmlText", item.htmlText ?: JSONObject.NULL)
                        .put("uri", item.uri?.toString() ?: JSONObject.NULL),
                )
            }
            return descriptionJson(clip.description).put("items", items)
        }

        fun clipOfJson(rawJson: String): ClipData {
            val obj = JSONObject(rawJson)
            val label = obj.opt("label").let { if (it === JSONObject.NULL) null else it as? String }
            val mimesArr = obj.optJSONArray("mimeTypes") ?: JSONArray()
            val mimeTypes = Array(mimesArr.length()) { i -> mimesArr.optString(i) }
            val isSensitive = obj.optBoolean("isSensitive", false)
            val itemsArr = obj.optJSONArray("items") ?: JSONArray()
            if (itemsArr.length() == 0) throw NacreTypeError("ClipData: expected at least one item")

            val description = ClipDescription(label, mimeTypes)
            if (isSensitive) {
                description.extras = PersistableBundle().apply { putBoolean(EXTRA_IS_SENSITIVE, true) }
            }

            fun itemAt(i: Int): ClipData.Item {
                val raw = itemsArr.getJSONObject(i)
                val text = raw.opt("text").let { if (it === JSONObject.NULL) null else it as? String }
                val htmlText = raw.opt("htmlText").let { if (it === JSONObject.NULL) null else it as? String }
                val uriText = raw.opt("uri").let { if (it === JSONObject.NULL) null else it as? String }
                val uri = uriText?.let { Uri.parse(it) }
                return ClipData.Item(text, htmlText, null, uri)
            }

            val clip = ClipData(description, itemAt(0))
            for (i in 1 until itemsArr.length()) {
                clip.addItem(itemAt(i))
            }
            return clip
        }
    }
}

internal object ToastCoordinator {
    fun durationValue(name: String): Int = when (name) {
        "short" -> Toast.LENGTH_SHORT
        "long" -> Toast.LENGTH_LONG
        else -> throw NacreTypeError("duration has no value \"$name\"; expected one of: short / long")
    }

    fun emitShown(emitter: NativeBridge.Emitter, toast: Any) {
        emitter.plain(toast, "show")
    }

    fun emitHidden(emitter: NativeBridge.Emitter, toast: Any) {
        emitter.plain(toast, "close")
    }

    fun createToast(
        app: Application,
        text: String,
        durationName: String,
        emitter: NativeBridge.Emitter,
    ): Toast {
        val toast = Toast(app)
        toast.setText(text)
        toast.duration = durationValue(durationName)
        toast.addCallback(object : Toast.Callback() {
            override fun onToastShown() = emitShown(emitter, toast)
            override fun onToastHidden() = emitHidden(emitter, toast)
        })
        return toast
    }
}

internal object PermissionsCoordinator {
    private val nextKey = AtomicInteger(1)
    private val main: Handler by lazy { Handler(Looper.getMainLooper()) }

    fun normalizeNames(rawNames: List<String>): List<String> {
        val unique = LinkedHashSet<String>()
        for (raw in rawNames) {
            if (raw.isEmpty()) throw NacreTypeError("requestPermissions: the permission name is empty")
            unique.add(raw)
        }
        if (unique.isEmpty()) throw NacreRangeError("requestPermissions: at least one permission name is required")
        return unique.toList()
    }

    fun checkResult(code: Int): String =
        if (code == PackageManager.PERMISSION_GRANTED) "granted" else "denied"

    fun startRequest(
        callId: Int,
        names: List<String>,
        isGranted: (String) -> Boolean,
        isDestroyed: () -> Boolean,
        settle: Settle,
        launch: (Array<String>, (Map<String, Boolean>) -> Unit) -> Unit,
        onFinally: (() -> Unit)? = null,
    ) {
        if (isDestroyed()) {
            onFinally?.invoke()
            settle.reject(callId, "InvalidStateError", "Failed to execute 'requestPermissions' on 'Activity': the activity has been destroyed")
            return
        }
        val ordered = normalizeNames(names)
        if (ordered.all(isGranted)) {
            onFinally?.invoke()
            val body = ordered.joinToString(",", "{", "}") {
                "${JSONObject.quote(it)}:\"granted\""
            }
            settle.json(callId, body)
            return
        }

        launch(ordered.toTypedArray()) { grants ->
            onFinally?.invoke()
            if (grants.isEmpty()) {
                settle.reject(callId, "AbortError", "The permission request was cancelled")
                return@launch
            }
            val body = ordered.joinToString(",", "{", "}") { n ->
                val allowed = grants[n] ?: isGranted(n)
                "${JSONObject.quote(n)}:\"${if (allowed) "granted" else "denied"}\""
            }
            settle.json(callId, body)
        }
    }

    fun requestedPermissions(app: Application): List<String> {
        @Suppress("DEPRECATION")
        val info = app.packageManager.getPackageInfo(app.packageName, PackageManager.GET_PERMISSIONS)
        return (info.requestedPermissions ?: emptyArray()).toList()
    }

    fun requestPermissions(
        activity: ComponentActivity,
        names: List<String>,
        callId: Int,
        settle: Settle,
    ) {
        var settled = false
        var launcher: ActivityResultLauncher<Array<String>>? = null
        lateinit var observer: LifecycleEventObserver
        fun finish() {
            main.post {
                activity.lifecycle.removeObserver(observer)
                launcher?.unregister()
                launcher = null
            }
        }
        observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_DESTROY && !settled) {
                settled = true
                finish()
                settle.reject(callId, "AbortError", "The activity was destroyed before the user answered")
            }
        }
        activity.lifecycle.addObserver(observer)

        startRequest(
            callId = callId,
            names = names,
            isGranted = { activity.checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED },
            isDestroyed = { activity.isDestroyed || activity.lifecycle.currentState == Lifecycle.State.DESTROYED },
            settle = object : Settle {
                override fun json(callId: Int, json: String) {
                    if (settled) return
                    settled = true
                    finish()
                    settle.json(callId, json)
                }
                override fun bytes(callId: Int, data: ByteArray) {}
                override fun obj(callId: Int, value: Any) {}
                override fun reject(callId: Int, name: String, message: String) {
                    if (settled) return
                    settled = true
                    finish()
                    settle.reject(callId, name, message)
                }
            },
            launch = { req, onResult ->
                val key = "nacre.permissions.${nextKey.getAndIncrement()}"
                val reg = activity.activityResultRegistry.register(
                    key,
                    ActivityResultContracts.RequestMultiplePermissions(),
                ) { grants ->
                    onResult(grants)
                }
                launcher = reg
                reg.launch(req)
            },
        )
    }
}
