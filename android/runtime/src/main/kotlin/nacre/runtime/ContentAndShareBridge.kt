// ContentResolver, View ReceiveContent (Android 12+ / API 31+), and Activity system Share sheet services.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.app.PendingIntent
import android.content.ActivityNotFoundException
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ComponentName
import android.content.ContentResolver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.ContentInfo
import android.view.OnReceiveContentListener
import android.view.View
import android.webkit.MimeTypeMap
import androidx.activity.ComponentActivity
import androidx.annotation.RequiresApi
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileNotFoundException
import java.io.IOException
import java.util.IdentityHashMap
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

internal object ReceiveContentBridge {
    data class ValidatedMimeTypes(val types: List<String>, val hasWildcardWarning: Boolean)

    fun sourceCode(name: String): Int = when (name) {
        "app" -> ContentInfo.SOURCE_APP
        "clipboard" -> ContentInfo.SOURCE_CLIPBOARD
        "inputMethod" -> ContentInfo.SOURCE_INPUT_METHOD
        "dragAndDrop" -> ContentInfo.SOURCE_DRAG_AND_DROP
        "autofill" -> ContentInfo.SOURCE_AUTOFILL
        "processText" -> ContentInfo.SOURCE_PROCESS_TEXT
        else -> throw NacreTypeError(
            "receiveContent source has no value \"$name\"; expected one of: app / clipboard / inputMethod / dragAndDrop / autofill / processText",
        )
    }

    fun sourceName(code: Int): String = when (code) {
        ContentInfo.SOURCE_CLIPBOARD -> "clipboard"
        ContentInfo.SOURCE_INPUT_METHOD -> "inputMethod"
        ContentInfo.SOURCE_DRAG_AND_DROP -> "dragAndDrop"
        ContentInfo.SOURCE_AUTOFILL -> "autofill"
        ContentInfo.SOURCE_PROCESS_TEXT -> "processText"
        else -> "app"
    }

    fun validateMimeTypes(raw: List<String>): ValidatedMimeTypes {
        val out = ArrayList<String>(raw.size)
        var wildcard = false
        for (item in raw) {
            if (item.isEmpty()) {
                throw NacreTypeError("receiveContentMimeTypes: MIME types cannot be empty strings")
            }
            if (item.startsWith("*")) {
                wildcard = true
            }
            out.add(item)
        }
        return ValidatedMimeTypes(out, wildcard)
    }
}

internal class ContentResolverService(
    private val app: Application,
    private val settle: Settle,
) {
    private val resolver by lazy(LazyThreadSafetyMode.NONE) { app.contentResolver }
    private val readers: ExecutorService = Executors.newFixedThreadPool(2) { r ->
        Thread(r, "nacre.content.read").apply { isDaemon = true }
    }

    fun getType(uri: String): String? = resolver.getType(Uri.parse(uri))

    fun read(uriText: String, callId: Int) {
        readers.execute {
            val uri = Uri.parse(uriText)
            try {
                val bytes = resolver.openInputStream(uri)?.use { it.readBytes() }
                    ?: throw FileNotFoundException("the provider gave nothing for $uriText")
                settle.obj(callId, NacreBlob(bytes, resolver.getType(uri) ?: ""))
            } catch (e: OutOfMemoryError) {
                settle.reject(callId, "RangeError", outOfMemoryText(e))
            } catch (e: Throwable) {
                settle.json(callId, failureJson(uriText, e).toString())
            }
        }
    }

    private fun failureJson(uri: String, e: Throwable): JSONObject {
        val name = when (e) {
            is FileNotFoundException -> "NotFoundError"
            is SecurityException -> "NotAllowedError"
            else -> "NotReadableError"
        }
        val phrase = when (name) {
            "NotFoundError" -> "there is nothing at this address"
            "NotAllowedError" -> "this App may not read it"
            else -> "it could not be read"
        }
        val error = JSONObject()
            .put("name", name)
            .put("message", "read: $phrase: $uri")
            .put("exception", e.javaClass.simpleName)
            .put("detail", e.message ?: "")
        return JSONObject().put("@error", error)
    }

    fun close() {
        readers.shutdownNow()
    }
}

internal class ReceiveContentService(
    private val invokeCallbackNow: (Int, String) -> Unit,
    private val releaseCallback: (Int) -> Unit,
) {
    @RequiresApi(Build.VERSION_CODES.S)
    private inner class Receiver {
        private inner class Answer {
            var kind: String? = null
            var clip: ClipData? = null
        }

        val mimeTypesByView = IdentityHashMap<View, List<String>>()
        val callbacksByView = IdentityHashMap<View, Int>()
        val answers = IdentityHashMap<View, Answer>()

        private val listener = OnReceiveContentListener { view, payload -> receive(view, payload) }

        fun setTypes(view: View, types: List<String>, callbackId: Int) {
            callbacksByView.remove(view)?.let { prev ->
                if (prev != callbackId) releaseCallback(prev)
            }
            if (types.isEmpty()) {
                mimeTypesByView.remove(view)
                view.setOnReceiveContentListener(null, null)
                if (callbackId > 0) releaseCallback(callbackId)
            } else {
                mimeTypesByView[view] = types
                if (callbackId > 0) callbacksByView[view] = callbackId
                view.setOnReceiveContentListener(types.toTypedArray(), listener)
            }
        }

        fun getTypes(view: View): List<String> = mimeTypesByView[view] ?: emptyList()

        private fun receive(view: View, payload: ContentInfo): ContentInfo? {
            val cbId = callbacksByView[view] ?: return payload
            val detail = JSONObject()
                .put("clip", ClipboardBridge.clipJson(payload.clip))
                .put("source", ReceiveContentBridge.sourceName(payload.source))
                .put("isPlainTextRequested", (payload.flags and ContentInfo.FLAG_CONVERT_TO_PLAIN_TEXT) != 0)
                .put("linkUri", payload.linkUri?.toString() ?: JSONObject.NULL)
            val answer = Answer()
            val outer = answers.put(view, answer)
            try {
                invokeCallbackNow(cbId, "[$detail]")
            } finally {
                if (outer != null) answers[view] = outer else answers.remove(view)
            }
            return when (answer.kind) {
                "none" -> null
                "clip" -> ContentInfo.Builder(payload).setClip(answer.clip!!).build()
                else -> payload
            }
        }

        fun answer(view: View, kind: String, clipJson: String?) {
            val ans = answers[view] ?: return
            ans.clip = if (kind == "clip" && clipJson != null) ClipboardBridge.clipOfJson(clipJson) else null
            ans.kind = kind
        }

        fun perform(view: View, clipJson: String, sourceName: String, isPlainText: Boolean, linkUri: String?): String {
            val clip = ClipboardBridge.clipOfJson(clipJson)
            val source = ReceiveContentBridge.sourceCode(sourceName)
            val builder = ContentInfo.Builder(clip, source)
                .setFlags(if (isPlainText) ContentInfo.FLAG_CONVERT_TO_PLAIN_TEXT else 0)
            if (linkUri != null) {
                builder.setLinkUri(Uri.parse(linkUri))
            }
            val remaining = view.performReceiveContent(builder.build()) ?: return "null"
            return ClipboardBridge.clipJson(remaining.clip).toString()
        }

        fun close() {
            for ((v, _) in mimeTypesByView.toList()) {
                v.setOnReceiveContentListener(null, null)
            }
            mimeTypesByView.clear()
            for (cbId in callbacksByView.values) releaseCallback(cbId)
            callbacksByView.clear()
            answers.clear()
        }
    }

    private val receiver: Receiver? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) Receiver() else null

    fun isSupported(): Boolean = receiver != null

    fun setMimeTypes(view: View, types: List<String>, callbackId: Int): String {
        val r = receiver ?: throw NacreTypeError("receiveContentMimeTypes: requires Android 12 (API 31) or later")
        val validated = ReceiveContentBridge.validateMimeTypes(types)
        if (validated.hasWildcardWarning) {
            if (callbackId > 0) releaseCallback(callbackId)
            return "receiveContentMimeTypes: MIME types cannot start with '*'"
        }
        r.setTypes(view, validated.types, callbackId)
        return ""
    }

    fun getMimeTypesJson(view: View): String {
        val r = receiver ?: throw NacreTypeError("receiveContentMimeTypes: requires Android 12 (API 31) or later")
        return JSONArray(r.getTypes(view)).toString()
    }

    fun answerRemaining(view: View, kind: String, clipJson: String?) {
        receiver?.answer(view, kind, clipJson)
    }

    fun perform(view: View, clipJson: String, sourceName: String, isPlainText: Boolean, linkUri: String?): String {
        val r = receiver ?: throw NacreTypeError("performReceiveContent: requires Android 12 (API 31) or later")
        return r.perform(view, clipJson, sourceName, isPlainText, linkUri)
    }

    fun close() {
        receiver?.close()
    }
}

internal object ShareBridge {
    data class FileInput(val path: String, val mimeType: String?, val name: String?)

    data class ShareRequest(
        val text: String?,
        val url: String?,
        val title: String?,
        val subject: String?,
        val chooserTitle: String?,
        val files: List<FileInput>,
    ) {
        val hasContent: Boolean
            get() = !text.isNullOrEmpty() || !url.isNullOrEmpty() || files.isNotEmpty()
    }

    class ShareError(val domName: String, message: String) : RuntimeException(message)

    private fun optNonEmptyString(obj: JSONObject, key: String): String? {
        if (!obj.has(key) || obj.isNull(key)) return null
        val v = obj.opt(key) as? String ?: return null
        return v.takeIf { it.isNotEmpty() }
    }

    fun parseOptionsJson(json: String, where: String): ShareRequest {
        val obj = try {
            JSONObject(json)
        } catch (t: Throwable) {
            throw NacreTypeError("$where: expected a share options object")
        }
        val text = optNonEmptyString(obj, "text")
        val url = optNonEmptyString(obj, "url")
        val title = optNonEmptyString(obj, "title")
        val subject = optNonEmptyString(obj, "subject")
        val chooserTitle = optNonEmptyString(obj, "chooserTitle")

        val files = ArrayList<FileInput>()
        if (obj.has("files") && !obj.isNull("files")) {
            val arr = obj.optJSONArray("files")
                ?: throw NacreTypeError("$where: files must be an array")
            for (i in 0 until arr.length()) {
                val entry = arr.opt(i)
                when (entry) {
                    is String -> {
                        if (entry.isEmpty()) throw NacreTypeError("$where: files[$i] must be a non-empty path")
                        files.add(FileInput(entry, null, null))
                    }
                    is JSONObject -> {
                        val path = entry.opt("path") as? String
                        if (path.isNullOrEmpty()) throw NacreTypeError("$where: files[$i].path must be a non-empty string")
                        val mimeType = if (entry.has("mimeType") && !entry.isNull("mimeType")) {
                            (entry.opt("mimeType") as? String)?.takeIf { it.isNotEmpty() }
                                ?: throw NacreTypeError("$where: files[$i].mimeType must be a non-empty string")
                        } else null
                        val name = if (entry.has("name") && !entry.isNull("name")) {
                            (entry.opt("name") as? String)?.takeIf { it.isNotEmpty() }
                                ?: throw NacreTypeError("$where: files[$i].name must be a non-empty string")
                        } else null
                        files.add(FileInput(path, mimeType, name))
                    }
                    else -> throw NacreTypeError("$where: files[$i] must be a path string or ShareFile object")
                }
            }
        }
        return ShareRequest(text, url, title, subject, chooserTitle, files)
    }

    fun resolveShareableFile(rawPath: String, roots: List<File>): File {
        val parsedPath = if (rawPath.startsWith("file://")) {
            Uri.parse(rawPath).path
                ?: throw ShareError("InvalidAccessError", "share: invalid file URI: $rawPath")
        } else {
            rawPath
        }
        if (!parsedPath.startsWith("/")) {
            throw ShareError("InvalidAccessError", "share: path is outside shareable app directories: $rawPath")
        }
        val canonical = try {
            File(parsedPath).canonicalFile
        } catch (e: IOException) {
            throw ShareError("InvalidAccessError", "share: cannot resolve path $rawPath: ${e.message ?: ""}")
        }
        if (!ShareFileProvider.isInShareableRoots(canonical, roots)) {
            throw ShareError("InvalidAccessError", "share: path is outside shareable app directories: $rawPath")
        }
        if (!canonical.exists()) {
            throw ShareError("NotFoundError", "share: file does not exist: $rawPath")
        }
        if (canonical.isDirectory || !canonical.isFile) {
            throw ShareError("InvalidAccessError", "share: cannot share a directory: $rawPath")
        }
        if (!canonical.canRead()) {
            throw ShareError("InvalidAccessError", "share: file is not readable: $rawPath")
        }
        return canonical
    }

    fun inferMimeType(file: File, displayName: String?): String {
        val candidates = listOfNotNull(displayName, file.name)
        for (candidate in candidates) {
            val dot = candidate.lastIndexOf('.')
            if (dot >= 0 && dot < candidate.length - 1) {
                val ext = candidate.substring(dot + 1).lowercase()
                val mime = MimeTypeMap.getSingleton()?.getMimeTypeFromExtension(ext)
                if (!mime.isNullOrEmpty()) return mime
            }
        }
        return "application/octet-stream"
    }

    fun commonMimeType(types: List<String>): String {
        if (types.isEmpty()) return "text/plain"
        val first = types[0]
        if (types.all { it == first }) return first
        val top = first.substringBefore('/', "")
        if (top.isNotEmpty() && types.all { it.substringBefore('/', "") == top }) {
            return "$top/*"
        }
        return "*/*"
    }
}

internal class ShareService(
    private val app: Application,
    private val settle: Settle,
) {
    private class PreparedShare(
        val intent: Intent,
        val uris: List<Uri>,
        val mimeTypes: List<String>,
    )

    private val mainHandler by lazy(LazyThreadSafetyMode.NONE) { Handler(Looper.getMainLooper()) }
    private val activeSessions = mutableSetOf<ShareSession>()

    private fun prepareShare(req: ShareBridge.ShareRequest): PreparedShare {
        val roots = ShareFileProvider.shareableRoots(app)
        val uris = ArrayList<Uri>(req.files.size)
        val mimeTypes = ArrayList<String>(req.files.size)

        for (fileInput in req.files) {
            val resolved = ShareBridge.resolveShareableFile(fileInput.path, roots)
            val uri = try {
                ShareFileProvider.contentUri(app, resolved, fileInput.name)
            } catch (_: IllegalArgumentException) {
                throw ShareBridge.ShareError("InvalidAccessError", "share: path cannot be shared by FileProvider: ${fileInput.path}")
            }
            val mime = fileInput.mimeType ?: ShareBridge.inferMimeType(resolved, fileInput.name)
            uris.add(uri)
            mimeTypes.add(mime)
        }

        val intent = Intent()
        val sharedText = when {
            req.text != null && req.url != null -> "${req.text}\n${req.url}"
            req.text != null -> req.text
            req.url != null -> req.url
            else -> null
        }
        if (sharedText != null) intent.putExtra(Intent.EXTRA_TEXT, sharedText)
        if (req.subject != null) intent.putExtra(Intent.EXTRA_SUBJECT, req.subject)
        if (req.title != null) intent.putExtra(Intent.EXTRA_TITLE, req.title)

        if (uris.isEmpty()) {
            intent.action = Intent.ACTION_SEND
            intent.type = "text/plain"
        } else {
            if (uris.size == 1) {
                intent.action = Intent.ACTION_SEND
                intent.type = mimeTypes[0]
                intent.putExtra(Intent.EXTRA_STREAM, uris[0])
            } else {
                intent.action = Intent.ACTION_SEND_MULTIPLE
                intent.type = ShareBridge.commonMimeType(mimeTypes)
                intent.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
            }
            val clipLabel = req.title ?: req.subject ?: ""
            val clip = ClipData.newUri(app.contentResolver, clipLabel, uris[0])
            for (i in 1 until uris.size) {
                clip.addItem(ClipData.Item(uris[i]))
            }
            intent.clipData = clip
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }

        return PreparedShare(intent, uris, mimeTypes)
    }

    fun canShare(activity: Activity, optionsJson: String): Boolean {
        val req = ShareBridge.parseOptionsJson(optionsJson, "canShare")
        if (!req.hasContent) return false
        if (activity.isDestroyed || activity.isFinishing) return false
        if ((activity as? ComponentActivity)?.lifecycle?.currentState == Lifecycle.State.DESTROYED) return false
        return try {
            prepareShare(req)
            true
        } catch (_: ShareBridge.ShareError) {
            false
        }
    }

    fun inspectJson(optionsJson: String): String {
        val req = ShareBridge.parseOptionsJson(optionsJson, "share")
        if (!req.hasContent) {
            throw NacreTypeError("share: at least one of text, url, or non-empty files is required")
        }
        val prepared = prepareShare(req)
        val intent = prepared.intent
        return JSONObject()
            .put("action", intent.action ?: JSONObject.NULL)
            .put("type", intent.type ?: JSONObject.NULL)
            .put("text", intent.getStringExtra(Intent.EXTRA_TEXT) ?: JSONObject.NULL)
            .put("title", intent.getStringExtra(Intent.EXTRA_TITLE) ?: JSONObject.NULL)
            .put("subject", intent.getStringExtra(Intent.EXTRA_SUBJECT) ?: JSONObject.NULL)
            .put("chooserTitle", req.chooserTitle ?: JSONObject.NULL)
            .put("uris", JSONArray(prepared.uris.map { it.toString() }))
            .put("mimeTypes", JSONArray(prepared.mimeTypes))
            .put("clipItemCount", intent.clipData?.itemCount ?: 0)
            .put("grantReadPermission", (intent.flags and Intent.FLAG_GRANT_READ_URI_PERMISSION) != 0)
            .toString()
    }

    fun share(activity: Activity, optionsJson: String, callId: Int) {
        try {
            val req = ShareBridge.parseOptionsJson(optionsJson, "share")
            if (!req.hasContent) {
                throw NacreTypeError("share: at least one of text, url, or non-empty files is required")
            }
            val component = activity as? ComponentActivity
                ?: throw NacreTypeError("the activity must extend androidx.activity.ComponentActivity")
            if (component.isDestroyed || component.isFinishing ||
                component.lifecycle.currentState == Lifecycle.State.DESTROYED
            ) {
                throw ShareBridge.ShareError("InvalidStateError", "Failed to execute 'share' on 'Activity': the activity has been destroyed")
            }
            if (component.lifecycle.currentState != Lifecycle.State.RESUMED) {
                throw ShareBridge.ShareError("InvalidStateError", "Failed to execute 'share' on 'Activity': the activity is not resumed")
            }
            if (activeSessions.any { it.activity === component }) {
                throw ShareBridge.ShareError("InvalidStateError", "Failed to execute 'share' on 'Activity': a share sheet is already open on this activity")
            }
            val prepared = prepareShare(req)
            ShareSession(component, callId).start(prepared.intent, req.chooserTitle)
        } catch (e: NacreTypeError) {
            settle.reject(callId, "TypeError", e.message ?: "")
        } catch (e: ShareBridge.ShareError) {
            settle.reject(callId, e.domName, e.message ?: "")
        }
    }

    fun close() {
        for (session in activeSessions.toList()) {
            session.cancelOnClose()
        }
        activeSessions.clear()
    }

    private inner class ShareSession(
        val activity: ComponentActivity,
        private val callId: Int,
    ) {
        private var settled = false
        private var observing = false
        private var sawPause = false
        private var receiverRegistered = false
        private var pendingIntent: PendingIntent? = null
        private val action = "${app.packageName}.nacre.SHARE_RESULT.$callId"

        private val cancelFallback = Runnable {
            settleResult {
                settle.json(
                    callId,
                    JSONObject().put("completed", false).put("target", JSONObject.NULL).toString(),
                )
            }
        }

        private val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) {
                val chosen: ComponentName? = if (Build.VERSION.SDK_INT >= 33) {
                    intent.getParcelableExtra(Intent.EXTRA_CHOSEN_COMPONENT, ComponentName::class.java)
                } else {
                    @Suppress("DEPRECATION")
                    intent.getParcelableExtra(Intent.EXTRA_CHOSEN_COMPONENT)
                }
                settleResult {
                    settle.json(
                        callId,
                        JSONObject()
                            .put("completed", true)
                            .put("target", chosen?.flattenToString() ?: JSONObject.NULL)
                            .toString(),
                    )
                }
            }
        }

        private val lifecycleObserver = LifecycleEventObserver { _, event ->
            if (!observing || settled) return@LifecycleEventObserver
            when (event) {
                Lifecycle.Event.ON_PAUSE -> {
                    sawPause = true
                    mainHandler.removeCallbacks(cancelFallback)
                }
                Lifecycle.Event.ON_RESUME -> {
                    if (sawPause) {
                        mainHandler.removeCallbacks(cancelFallback)
                        mainHandler.postDelayed(cancelFallback, CANCEL_GRACE_MS)
                    }
                }
                Lifecycle.Event.ON_DESTROY -> {
                    settleResult {
                        settle.reject(callId, "AbortError", "The activity was destroyed before sharing completed")
                    }
                }
                else -> {}
            }
        }

        fun start(shareIntent: Intent, chooserTitle: String?) {
            activeSessions.add(this)
            val broadcastIntent = Intent(action).setPackage(app.packageName)
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
            val sender = PendingIntent.getBroadcast(app, callId, broadcastIntent, flags)
            pendingIntent = sender

            val filter = IntentFilter(action)
            if (Build.VERSION.SDK_INT >= 33) {
                app.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED)
            } else {
                app.registerReceiver(receiver, filter)
            }
            receiverRegistered = true

            activity.lifecycle.addObserver(lifecycleObserver)
            observing = true

            val chooser = Intent.createChooser(shareIntent, chooserTitle, sender.intentSender)
            try {
                activity.startActivity(chooser)
            } catch (e: ActivityNotFoundException) {
                settleResult { settle.reject(callId, "NotSupportedError", "No app on this device can share this content: $e") }
            } catch (e: SecurityException) {
                settleResult { settle.reject(callId, "NotAllowedError", "Sharing was blocked by the system: $e") }
            } catch (e: Exception) {
                settleResult { settle.reject(callId, "OperationError", "Failed to open share sheet: $e") }
            }
        }

        fun cancelOnClose() {
            settleResult {
                settle.reject(callId, "AbortError", "The runtime shut down before sharing completed")
            }
        }

        private inline fun settleResult(body: () -> Unit) {
            if (settled) return
            settled = true
            observing = false
            activeSessions.remove(this)
            mainHandler.removeCallbacks(cancelFallback)
            activity.lifecycle.removeObserver(lifecycleObserver)
            if (receiverRegistered) {
                receiverRegistered = false
                try {
                    app.unregisterReceiver(receiver)
                } catch (_: IllegalArgumentException) {
                }
            }
            pendingIntent?.cancel()
            pendingIntent = null
            body()
        }
    }

    companion object {
        private const val CANCEL_GRACE_MS = 250L
    }
}
