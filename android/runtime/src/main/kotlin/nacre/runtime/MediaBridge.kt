// Media picker (PickVisualMedia / PickMultipleVisualMedia), camera capture (TakePicture),
// MediaStore constants, and ContentResolver write / persistable URI permission bindings.
package nacre.runtime

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.Application
import android.content.ActivityNotFoundException
import android.content.ContentResolver
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.ext.SdkExtensions
import android.provider.MediaStore
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContract
import androidx.activity.result.contract.ActivityResultContracts.PickMultipleVisualMedia
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.activity.result.contract.ActivityResultContracts.TakePicture
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileNotFoundException
import java.io.IOException
import java.util.Base64
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

internal object MediaBridge {
    private const val MAX_SAFE = 9007199254740991.0

    data class ContentColumnEntry(val key: String, val value: Any?)

    class CaptureError(val errorName: String, message: String) : Exception(message)

    fun mediaType(name: String): PickVisualMedia.VisualMediaType = when (name) {
        "imageAndVideo" -> PickVisualMedia.ImageAndVideo
        "imageOnly" -> PickVisualMedia.ImageOnly
        "videoOnly" -> PickVisualMedia.VideoOnly
        else -> throw NacreTypeError("pickVisualMediaType: invalid value '$name'")
    }

    fun defaultTab(name: String): PickVisualMedia.DefaultTab = when (name) {
        "photos" -> PickVisualMedia.DefaultTab.PhotosTab
        "albums" -> PickVisualMedia.DefaultTab.AlbumsTab
        else -> throw NacreTypeError("pickVisualMediaTab: invalid value '$name'")
    }

    fun grantFlags(read: Boolean, write: Boolean): Int {
        var flags = 0
        if (read) flags = flags or Intent.FLAG_GRANT_READ_URI_PERMISSION
        if (write) flags = flags or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
        if (flags == 0) throw NacreTypeError("persistableUriPermission: read or write must be true")
        return flags
    }

    fun parseContentEntries(json: String, where: String): List<ContentColumnEntry> {
        val o = try {
            JSONObject(json)
        } catch (_: Exception) {
            throw NacreTypeError("$where: expected an object of column values")
        }
        val entries = ArrayList<ContentColumnEntry>(o.length())
        val keys = o.keys()
        while (keys.hasNext()) {
            val key = keys.next()
            if (key.isEmpty()) throw NacreTypeError("$where: a column name is empty")
            val raw = o.get(key)
            val converted: Any? = when {
                raw === JSONObject.NULL -> null
                raw is String -> raw
                raw is Boolean -> raw
                raw is Int -> raw.toLong()
                raw is Long -> raw
                raw is Number -> {
                    val d = raw.toDouble()
                    if (!d.isFinite()) throw NacreTypeError("$where: non-finite number for column $key")
                    if (d == Math.rint(d) && Math.abs(d) <= MAX_SAFE) d.toLong() else d
                }
                raw is JSONObject && raw.has("@bytes") && raw.length() == 1 -> {
                    val b64 = raw.optString("@bytes", "")
                    try {
                        Base64.getDecoder().decode(b64)
                    } catch (_: Exception) {
                        throw NacreTypeError("$where: invalid binary value for column $key")
                    }
                }
                else -> throw NacreTypeError("$where: unsupported value for column $key")
            }
            entries.add(ContentColumnEntry(key, converted))
        }
        return entries
    }

    fun validateCapturePath(rawPath: String, roots: List<File>): File {
        if (!rawPath.startsWith("/")) {
            throw CaptureError("InvalidAccessError", "takePicture: path is outside shareable app directories: $rawPath")
        }
        val rawFile = File(rawPath)
        val parentCanonical = try {
            rawFile.parentFile?.canonicalFile
        } catch (e: IOException) {
            throw CaptureError("InvalidAccessError", "takePicture: cannot resolve path $rawPath: ${e.message ?: ""}")
        } ?: throw CaptureError("InvalidAccessError", "takePicture: path is outside shareable app directories: $rawPath")

        val canonical = try {
            File(parentCanonical, rawFile.name).canonicalFile
        } catch (_: IOException) {
            File(parentCanonical, rawFile.name)
        }
        if (!ShareFileProvider.isInShareableRoots(canonical, roots)) {
            throw CaptureError("InvalidAccessError", "takePicture: path is outside shareable app directories: $rawPath")
        }
        if (!parentCanonical.exists() || !parentCanonical.isDirectory) {
            throw CaptureError("NotFoundError", "takePicture: parent directory does not exist: $rawPath")
        }
        if (canonical.exists()) {
            if (canonical.isDirectory || !canonical.isFile) {
                throw CaptureError("InvalidAccessError", "takePicture: cannot overwrite a directory: $rawPath")
            }
            if (!canonical.canWrite()) {
                throw CaptureError("InvalidAccessError", "takePicture: file is not writable: $rawPath")
            }
        }
        return canonical
    }

    fun failureJson(method: String, uri: String, e: Throwable): String {
        val text = e.message ?: ""
        val name = when {
            e is SecurityException -> "NotAllowedError"
            e is FileNotFoundException -> "NotFoundError"
            "ENOSPC" in text || "No space left" in text -> "QuotaExceededError"
            else -> "OperationError"
        }
        val phrase = when (name) {
            "NotAllowedError" -> "this App may not do this"
            "NotFoundError" -> "there is nothing at this address"
            "QuotaExceededError" -> "no space left on the device"
            else -> "the provider refused"
        }
        val error = JSONObject()
            .put("name", name)
            .put("message", "$method: $phrase: $uri")
            .put("exception", e.javaClass.simpleName)
            .put("detail", text)
        return JSONObject().put("@error", error).toString()
    }
}

internal class MediaServices(
    private val app: Application,
    private val settle: Settle,
) {
    private val resolver: ContentResolver by lazy(LazyThreadSafetyMode.NONE) { app.contentResolver }
    private val main: Handler by lazy(LazyThreadSafetyMode.NONE) { Handler(Looper.getMainLooper()) }
    private val writers: ExecutorService = Executors.newSingleThreadExecutor { r ->
        Thread(r, "nacre.content.write").apply { isDaemon = true }
    }

    // ---- MediaStore ----

    fun mediaConstantsJson(): String {
        val columns = JSONObject()
        for ((key, value) in COLUMNS) columns.put(key, value)
        if (Build.VERSION.SDK_INT >= 36) {
            columns.put("INFERRED_DATE", MediaStore.MediaColumns.INFERRED_DATE)
            columns.put("OEM_METADATA", MediaStore.MediaColumns.OEM_METADATA)
        }
        return JSONObject()
            .put("VOLUME_EXTERNAL", MediaStore.VOLUME_EXTERNAL)
            .put("VOLUME_EXTERNAL_PRIMARY", MediaStore.VOLUME_EXTERNAL_PRIMARY)
            .put("images", MediaStore.Images.Media.EXTERNAL_CONTENT_URI.toString())
            .put("video", MediaStore.Video.Media.EXTERNAL_CONTENT_URI.toString())
            .put("audio", MediaStore.Audio.Media.EXTERNAL_CONTENT_URI.toString())
            .put("downloads", MediaStore.Downloads.EXTERNAL_CONTENT_URI.toString())
            .put("columns", columns)
            .toString()
    }

    fun getContentUri(collection: String, volumeName: String): String {
        if (volumeName.isEmpty()) throw NacreTypeError("getContentUri: expected a volume name")
        val uri = when (collection) {
            "images" -> MediaStore.Images.Media.getContentUri(volumeName)
            "video" -> MediaStore.Video.Media.getContentUri(volumeName)
            "audio" -> MediaStore.Audio.Media.getContentUri(volumeName)
            "downloads" -> MediaStore.Downloads.getContentUri(volumeName)
            "files" -> MediaStore.Files.getContentUri(volumeName)
            else -> throw NacreTypeError("getContentUri: unknown collection '$collection'")
        }
        return uri.toString()
    }

    @SuppressLint("NewApi")
    fun pickImagesMaxLimit(): Int {
        val available = Build.VERSION.SDK_INT >= 33 || SdkExtensions.getExtensionVersion(Build.VERSION_CODES.R) >= 2
        return if (available) MediaStore.getPickImagesMaxLimit() else Int.MAX_VALUE
    }

    // ---- ContentResolver writing & persisted permissions ----

    private fun buildContentValues(entries: List<MediaBridge.ContentColumnEntry>): ContentValues {
        val values = ContentValues()
        for (e in entries) {
            when (val v = e.value) {
                null -> values.putNull(e.key)
                is String -> values.put(e.key, v)
                is Boolean -> values.put(e.key, v)
                is Long -> values.put(e.key, v)
                is Double -> values.put(e.key, v)
                is ByteArray -> values.put(e.key, v)
            }
        }
        return values
    }

    private fun background(callId: Int, name: String, uri: String, work: () -> String) {
        writers.execute {
            try {
                settle.json(callId, work())
            } catch (e: OutOfMemoryError) {
                settle.reject(callId, "RangeError", outOfMemoryText(e))
            } catch (e: Throwable) {
                settle.json(callId, MediaBridge.failureJson(name, uri, e))
            }
        }
    }

    fun insert(uriText: String, valuesJson: String, callId: Int) {
        try {
            val entries = MediaBridge.parseContentEntries(valuesJson, "insert")
            val uri = Uri.parse(uriText)
            background(callId, "insert", uriText) {
                val values = buildContentValues(entries)
                resolver.insert(uri, values)?.toString()?.let(JSONObject::quote) ?: "null"
            }
        } catch (e: NacreTypeError) {
            settle.reject(callId, "TypeError", e.message ?: "")
        }
    }

    fun update(uriText: String, valuesJson: String, callId: Int) {
        try {
            val entries = MediaBridge.parseContentEntries(valuesJson, "update")
            val uri = Uri.parse(uriText)
            background(callId, "update", uriText) {
                val values = buildContentValues(entries)
                resolver.update(uri, values, null, null).toString()
            }
        } catch (e: NacreTypeError) {
            settle.reject(callId, "TypeError", e.message ?: "")
        }
    }

    fun delete(uriText: String, callId: Int) {
        val uri = Uri.parse(uriText)
        background(callId, "delete", uriText) {
            resolver.delete(uri, null, null).toString()
        }
    }

    fun write(uriText: String, append: Boolean, blob: NacreBlob, callId: Int) {
        val uri = Uri.parse(uriText)
        val mode = if (append) "wa" else "wt"
        val bytes = blob.data
        background(callId, "write", uriText) {
            val stream = resolver.openOutputStream(uri, mode)
                ?: throw FileNotFoundException("the provider gave nothing for $uriText")
            stream.use { it.write(bytes) }
            "null"
        }
    }

    fun persistedUriPermissionsJson(): String {
        val list = JSONArray()
        for (p in resolver.persistedUriPermissions) {
            list.put(
                JSONObject()
                    .put("uri", p.uri.toString())
                    .put("isReadPermission", p.isReadPermission)
                    .put("isWritePermission", p.isWritePermission)
                    .put("persistedTime", p.persistedTime),
            )
        }
        return list.toString()
    }

    fun takeOrReleasePersistablePermissionJson(take: Boolean, uriText: String, read: Boolean, write: Boolean): String {
        val method = if (take) "takePersistableUriPermission" else "releasePersistableUriPermission"
        val flags = MediaBridge.grantFlags(read, write)
        return try {
            val uri = Uri.parse(uriText)
            if (take) resolver.takePersistableUriPermission(uri, flags)
            else resolver.releasePersistableUriPermission(uri, flags)
            "null"
        } catch (e: Exception) {
            MediaBridge.failureJson(method, uriText, e)
        }
    }

    // ---- Activity.pickVisualMedia & Activity.takePicture ----

    fun pickVisualMedia(activity: Activity, optionsJson: String, callId: Int) {
        val component = activity as? ComponentActivity ?: run {
            settle.reject(callId, "TypeError", "the activity must extend androidx.activity.ComponentActivity")
            return
        }
        val o = try {
            JSONObject(optionsJson)
        } catch (_: Exception) {
            settle.reject(callId, "TypeError", "pickVisualMedia: invalid options")
            return
        }
        val mimeType = if (o.isNull("mimeType") || !o.has("mimeType")) null else o.optString("mimeType")
        val type = try {
            if (mimeType != null) PickVisualMedia.SingleMimeType(mimeType)
            else MediaBridge.mediaType(o.optString("mediaType", "imageAndVideo"))
        } catch (e: NacreTypeError) {
            settle.reject(callId, "TypeError", e.message ?: "")
            return
        }
        val maxItems = o.optInt("maxItems", 1)
        if (maxItems < 1) {
            settle.reject(callId, "TypeError", "pickVisualMedia: maxItems must be at least 1")
            return
        }
        val tab = try {
            MediaBridge.defaultTab(o.optString("defaultTab", "photos"))
        } catch (e: NacreTypeError) {
            settle.reject(callId, "TypeError", e.message ?: "")
            return
        }
        val builder = PickVisualMediaRequest.Builder()
            .setMediaType(type)
            .setOrderedSelection(o.optBoolean("isOrderedSelection", false))
            .setDefaultTab(tab)
        if (o.has("accentColor") && !o.isNull("accentColor")) {
            builder.setAccentColor(o.getLong("accentColor"))
        }
        if (maxItems > 1) builder.setMaxItems(maxItems)
        val request = builder.build()
        if (maxItems > 1) {
            OneShotActivityResult(
                activity = component,
                key = "nacre.pickVisualMedia.$callId",
                contract = PickMultipleVisualMedia(maxItems),
                destroyMessage = "The activity was destroyed before the user picked",
                callId = callId,
                onResult = { list -> settle.json(callId, JSONArray(list.map { it.toString() }).toString()) },
                onLaunchError = { e ->
                    settle.reject(callId, "NotSupportedError", "No app on this device can pick photos: $e")
                },
            ).start(request)
        } else {
            OneShotActivityResult(
                activity = component,
                key = "nacre.pickVisualMedia.$callId",
                contract = PickVisualMedia(),
                destroyMessage = "The activity was destroyed before the user picked",
                callId = callId,
                onResult = { uri -> settle.json(callId, JSONArray(listOfNotNull(uri?.toString())).toString()) },
                onLaunchError = { e ->
                    settle.reject(callId, "NotSupportedError", "No app on this device can pick photos: $e")
                },
            ).start(request)
        }
    }

    private class CaptureTarget(val file: File, val createdByUs: Boolean)

    private fun prepareCaptureTarget(validated: File?): CaptureTarget {
        if (validated == null) {
            val file = try {
                File.createTempFile("nacre-camera-", ".jpg", app.cacheDir).canonicalFile
            } catch (e: IOException) {
                throw MediaBridge.CaptureError("OperationError", "takePicture: failed to create output file: ${e.message ?: ""}")
            }
            return CaptureTarget(file, createdByUs = true)
        }
        if (validated.exists()) {
            return CaptureTarget(validated, createdByUs = false)
        }
        val created = try {
            validated.createNewFile()
        } catch (e: IOException) {
            throw MediaBridge.CaptureError("OperationError", "takePicture: failed to create output file: ${e.message ?: ""}")
        }
        if (!created && !validated.exists()) {
            throw MediaBridge.CaptureError("OperationError", "takePicture: failed to create output file: ${validated.path}")
        }
        return CaptureTarget(validated, createdByUs = true)
    }

    fun takePicture(activity: Activity, rawPath: String?, callId: Int) {
        val component = activity as? ComponentActivity ?: run {
            settle.reject(callId, "TypeError", "the activity must extend androidx.activity.ComponentActivity")
            return
        }
        val validated = try {
            rawPath?.let { MediaBridge.validateCapturePath(it, ShareFileProvider.shareableRoots(app)) }
        } catch (e: MediaBridge.CaptureError) {
            settle.reject(callId, e.errorName, e.message ?: "")
            return
        }
        @Suppress("DEPRECATION")
        val requested = app.packageManager.getPackageInfo(
            app.packageName, PackageManager.GET_PERMISSIONS,
        ).requestedPermissions ?: emptyArray()
        if (Manifest.permission.CAMERA in requested &&
            activity.checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED
        ) {
            settle.reject(
                callId,
                "NotAllowedError",
                "takePicture: android.permission.CAMERA is declared in the manifest but has not been granted",
            )
            return
        }
        val target = try {
            prepareCaptureTarget(validated)
        } catch (e: MediaBridge.CaptureError) {
            settle.reject(callId, e.errorName, e.message ?: "")
            return
        }
        val uri = try {
            ShareFileProvider.contentUri(app, target.file)
        } catch (_: IllegalArgumentException) {
            if (target.createdByUs) target.file.delete()
            settle.reject(
                callId,
                "InvalidAccessError",
                "takePicture: path cannot be shared with camera via FileProvider: ${target.file.path}",
            )
            return
        }
        val cleanup = { if (target.createdByUs) { target.file.delete(); Unit } }
        OneShotActivityResult(
            activity = component,
            key = "nacre.takePicture.$callId",
            contract = TakePicture(),
            destroyMessage = "The activity was destroyed before the user took a picture",
            callId = callId,
            onResult = { taken ->
                if (taken) {
                    settle.json(callId, JSONObject.quote(target.file.path))
                } else {
                    cleanup()
                    settle.json(callId, "null")
                }
            },
            onCleanup = cleanup,
            onLaunchError = { e ->
                val name = when (e) {
                    is SecurityException -> "NotAllowedError"
                    is ActivityNotFoundException -> "NotSupportedError"
                    else -> "OperationError"
                }
                settle.reject(callId, name, "takePicture: $e")
            },
        ).start(uri)
    }

    private inner class OneShotActivityResult<I, O>(
        private val activity: ComponentActivity,
        private val key: String,
        private val contract: ActivityResultContract<I, O>,
        private val destroyMessage: String,
        private val callId: Int,
        private val onResult: (O) -> Unit,
        private val onCleanup: () -> Unit = {},
        private val onLaunchError: (Exception) -> Unit,
    ) {
        private var settled = false
        private var launcher: ActivityResultLauncher<I>? = null
        private val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_DESTROY) {
                finish {
                    onCleanup()
                    settle.reject(callId, "AbortError", destroyMessage)
                }
            }
        }

        fun start(input: I) {
            if (activity.isDestroyed || activity.lifecycle.currentState == Lifecycle.State.DESTROYED) {
                finish {
                    onCleanup()
                    settle.reject(callId, "AbortError", destroyMessage)
                }
                return
            }
            val l = activity.activityResultRegistry.register(key, contract) { result ->
                finish { onResult(result) }
            }
            launcher = l
            activity.lifecycle.addObserver(observer)
            try {
                l.launch(input)
            } catch (e: Exception) {
                finish {
                    onCleanup()
                    onLaunchError(e)
                }
            }
        }

        private inline fun finish(body: () -> Unit) {
            if (settled) return
            settled = true
            activity.lifecycle.removeObserver(observer)
            launcher?.let { l -> main.post { l.unregister() } }
            body()
        }
    }

    fun close() {
        writers.shutdownNow()
    }

    companion object {
        private val COLUMNS = listOf(
            "ALBUM" to MediaStore.MediaColumns.ALBUM,
            "ALBUM_ARTIST" to MediaStore.MediaColumns.ALBUM_ARTIST,
            "ARTIST" to MediaStore.MediaColumns.ARTIST,
            "AUTHOR" to MediaStore.MediaColumns.AUTHOR,
            "BITRATE" to MediaStore.MediaColumns.BITRATE,
            "BUCKET_DISPLAY_NAME" to MediaStore.MediaColumns.BUCKET_DISPLAY_NAME,
            "BUCKET_ID" to MediaStore.MediaColumns.BUCKET_ID,
            "CAPTURE_FRAMERATE" to MediaStore.MediaColumns.CAPTURE_FRAMERATE,
            "CD_TRACK_NUMBER" to MediaStore.MediaColumns.CD_TRACK_NUMBER,
            "COMPILATION" to MediaStore.MediaColumns.COMPILATION,
            "COMPOSER" to MediaStore.MediaColumns.COMPOSER,
            "DATE_ADDED" to MediaStore.MediaColumns.DATE_ADDED,
            "DATE_EXPIRES" to MediaStore.MediaColumns.DATE_EXPIRES,
            "DATE_MODIFIED" to MediaStore.MediaColumns.DATE_MODIFIED,
            "DATE_TAKEN" to MediaStore.MediaColumns.DATE_TAKEN,
            "DISC_NUMBER" to MediaStore.MediaColumns.DISC_NUMBER,
            "DISPLAY_NAME" to MediaStore.MediaColumns.DISPLAY_NAME,
            "DOCUMENT_ID" to MediaStore.MediaColumns.DOCUMENT_ID,
            "DURATION" to MediaStore.MediaColumns.DURATION,
            "GENERATION_ADDED" to MediaStore.MediaColumns.GENERATION_ADDED,
            "GENERATION_MODIFIED" to MediaStore.MediaColumns.GENERATION_MODIFIED,
            "GENRE" to MediaStore.MediaColumns.GENRE,
            "HEIGHT" to MediaStore.MediaColumns.HEIGHT,
            "INSTANCE_ID" to MediaStore.MediaColumns.INSTANCE_ID,
            "IS_DOWNLOAD" to MediaStore.MediaColumns.IS_DOWNLOAD,
            "IS_DRM" to MediaStore.MediaColumns.IS_DRM,
            "IS_FAVORITE" to MediaStore.MediaColumns.IS_FAVORITE,
            "IS_PENDING" to MediaStore.MediaColumns.IS_PENDING,
            "IS_TRASHED" to MediaStore.MediaColumns.IS_TRASHED,
            "MIME_TYPE" to MediaStore.MediaColumns.MIME_TYPE,
            "NUM_TRACKS" to MediaStore.MediaColumns.NUM_TRACKS,
            "ORIENTATION" to MediaStore.MediaColumns.ORIENTATION,
            "ORIGINAL_DOCUMENT_ID" to MediaStore.MediaColumns.ORIGINAL_DOCUMENT_ID,
            "OWNER_PACKAGE_NAME" to MediaStore.MediaColumns.OWNER_PACKAGE_NAME,
            "RELATIVE_PATH" to MediaStore.MediaColumns.RELATIVE_PATH,
            "RESOLUTION" to MediaStore.MediaColumns.RESOLUTION,
            "SIZE" to MediaStore.MediaColumns.SIZE,
            "TITLE" to MediaStore.MediaColumns.TITLE,
            "VOLUME_NAME" to MediaStore.MediaColumns.VOLUME_NAME,
            "WIDTH" to MediaStore.MediaColumns.WIDTH,
            "WRITER" to MediaStore.MediaColumns.WRITER,
            "XMP" to MediaStore.MediaColumns.XMP,
            "YEAR" to MediaStore.MediaColumns.YEAR,
        )
    }
}
