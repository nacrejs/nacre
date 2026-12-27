// Async AImageDecoder decoding, Bitmap bulk RGBA pixel transfer, and AnimatedImageDrawable event coordination.
package nacre.runtime

import android.app.Application
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.graphics.Rect
import android.graphics.drawable.Animatable2
import android.graphics.drawable.AnimatedImageDrawable
import android.graphics.drawable.Drawable
import android.os.Handler
import android.os.Looper
import org.json.JSONObject
import java.io.File
import java.io.FileNotFoundException
import java.io.IOException
import java.nio.ByteBuffer
import java.util.IdentityHashMap
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import kotlin.math.floor

internal class NacreNoModificationAllowedError(message: String) : RuntimeException(message)

internal object ImageDecoderBridge {
    data class TargetSize(val width: Int, val height: Int)
    data class CropRect(val left: Int, val top: Int, val right: Int, val bottom: Int)
    data class ParsedOptions(
        val targetSize: TargetSize? = null,
        val targetSampleSize: Int? = null,
        val crop: CropRect? = null,
        val allocator: Int? = null,
        val memoryPolicy: Int? = null,
        val isMutableRequired: Boolean? = null,
        val isUnpremultipliedRequired: Boolean? = null,
        val decodeAsAlphaMaskEnabled: Boolean? = null,
    )

    fun allocatorCode(name: String): Int = when (name) {
        "default" -> ImageDecoder.ALLOCATOR_DEFAULT
        "software" -> ImageDecoder.ALLOCATOR_SOFTWARE
        "sharedMemory" -> ImageDecoder.ALLOCATOR_SHARED_MEMORY
        "hardware" -> ImageDecoder.ALLOCATOR_HARDWARE
        else -> throw NacreTypeError(
            "allocator has no value \"$name\"; expected one of: default / software / sharedMemory / hardware",
        )
    }

    fun memoryPolicyCode(name: String): Int = when (name) {
        "default" -> ImageDecoder.MEMORY_POLICY_DEFAULT
        "lowRam" -> ImageDecoder.MEMORY_POLICY_LOW_RAM
        else -> throw NacreTypeError(
            "memorySizePolicy has no value \"$name\"; expected one of: default / lowRam",
        )
    }

    private fun optIntField(obj: JSONObject, key: String, what: String): Int {
        if (!obj.has(key) || obj.isNull(key)) {
            throw NacreTypeError("$what: $key must be a number")
        }
        val v = obj.opt(key)
        if (v !is Number) throw NacreTypeError("$what: $key must be a number")
        val d = v.toDouble()
        if (!d.isFinite() || d != floor(d)) {
            throw NacreRangeError("$what: $key must be a finite integer")
        }
        if (d < Int.MIN_VALUE || d > Int.MAX_VALUE) {
            throw NacreRangeError("$what: $key out of range")
        }
        return d.toInt()
    }

    private fun optBooleanField(obj: JSONObject, primary: String, alias: String): Boolean? {
        val key = when {
            obj.has(primary) && !obj.isNull(primary) -> primary
            obj.has(alias) && !obj.isNull(alias) -> alias
            else -> return null
        }
        val v = obj.opt(key)
        if (v !is Boolean) throw NacreTypeError("AImageDecoder options.$key must be a boolean")
        return v
    }

    fun parseOptions(json: String): ParsedOptions {
        val trimmed = json.trim()
        if (trimmed.isEmpty() || trimmed == "null") return ParsedOptions()
        val obj = try {
            JSONObject(trimmed)
        } catch (e: Throwable) {
            throw NacreTypeError("AImageDecoder: invalid options: ${e.message}")
        }

        val hasTargetSize = obj.has("targetSize") && !obj.isNull("targetSize")
        val hasSampleSize = obj.has("targetSampleSize") && !obj.isNull("targetSampleSize")
        if (hasTargetSize && hasSampleSize) {
            throw NacreTypeError("AImageDecoder options cannot specify both targetSize and targetSampleSize")
        }

        var targetSize: TargetSize? = null
        if (hasTargetSize) {
            val sz = obj.optJSONObject("targetSize")
                ?: throw NacreTypeError("AImageDecoder options.targetSize must be an object")
            val w = optIntField(sz, "width", "targetSize")
            val h = optIntField(sz, "height", "targetSize")
            if (w <= 0 || h <= 0) {
                throw NacreRangeError("AImageDecoder: targetSize width and height must be positive")
            }
            targetSize = TargetSize(w, h)
        }

        var targetSampleSize: Int? = null
        if (hasSampleSize) {
            val sample = optIntField(obj, "targetSampleSize", "AImageDecoder")
            if (sample <= 0) {
                throw NacreRangeError("AImageDecoder: targetSampleSize must be positive")
            }
            targetSampleSize = sample
        }

        var crop: CropRect? = null
        if (obj.has("crop") && !obj.isNull("crop")) {
            val c = obj.optJSONObject("crop")
                ?: throw NacreTypeError("AImageDecoder options.crop must be an object")
            val left = optIntField(c, "left", "crop")
            val top = optIntField(c, "top", "crop")
            val right = optIntField(c, "right", "crop")
            val bottom = optIntField(c, "bottom", "crop")
            if (left < 0 || top < 0 || right <= left || bottom <= top) {
                throw NacreRangeError("AImageDecoder: crop rectangle has invalid bounds")
            }
            crop = CropRect(left, top, right, bottom)
        }

        val allocator = if (obj.has("allocator") && !obj.isNull("allocator")) {
            val name = obj.opt("allocator") as? String
                ?: throw NacreTypeError("AImageDecoder options.allocator must be a string")
            allocatorCode(name)
        } else null

        val memoryPolicy = if (obj.has("memorySizePolicy") && !obj.isNull("memorySizePolicy")) {
            val name = obj.opt("memorySizePolicy") as? String
                ?: throw NacreTypeError("AImageDecoder options.memorySizePolicy must be a string")
            memoryPolicyCode(name)
        } else null

        return ParsedOptions(
            targetSize = targetSize,
            targetSampleSize = targetSampleSize,
            crop = crop,
            allocator = allocator,
            memoryPolicy = memoryPolicy,
            isMutableRequired = optBooleanField(obj, "mutable", "isMutableRequired"),
            isUnpremultipliedRequired = optBooleanField(obj, "unpremultiplied", "isUnpremultipliedRequired"),
            decodeAsAlphaMaskEnabled = optBooleanField(obj, "decodeAsAlphaMask", "decodeAsAlphaMaskEnabled"),
        )
    }
}

internal object BitmapPixelCodec {
    fun argbToRgbaBytes(argb: IntArray): ByteArray {
        val out = ByteArray(argb.size * 4)
        var i = 0
        var o = 0
        while (i < argb.size) {
            val c = argb[i++]
            out[o++] = ((c ushr 16) and 0xff).toByte()
            out[o++] = ((c ushr 8) and 0xff).toByte()
            out[o++] = (c and 0xff).toByte()
            out[o++] = ((c ushr 24) and 0xff).toByte()
        }
        return out
    }

    fun rgbaBytesToArgb(rgba: ByteArray): IntArray {
        if (rgba.size % 4 != 0) {
            throw NacreRangeError("setPixels: byte length (${rgba.size}) must be a multiple of 4")
        }
        val out = IntArray(rgba.size / 4)
        var i = 0
        var o = 0
        while (i < rgba.size) {
            val r = rgba[i++].toInt() and 0xff
            val g = rgba[i++].toInt() and 0xff
            val b = rgba[i++].toInt() and 0xff
            val a = rgba[i++].toInt() and 0xff
            out[o++] = (a shl 24) or (r shl 16) or (g shl 8) or b
        }
        return out
    }

    fun validateRect(bmpWidth: Int, bmpHeight: Int, x: Int, y: Int, w: Int, h: Int) {
        if (x < 0 || y < 0 || w <= 0 || h <= 0) {
            throw NacreRangeError("Bitmap pixels rect ($x, $y, $w, $h) must be non-negative with positive size")
        }
        if (x.toLong() + w.toLong() > bmpWidth.toLong() || y.toLong() + h.toLong() > bmpHeight.toLong()) {
            throw NacreRangeError(
                "Bitmap pixels rect ($x, $y, $w, $h) exceeds bitmap dimensions (${bmpWidth}x${bmpHeight})",
            )
        }
    }

    fun validateBitmapReadable(bitmap: Bitmap) {
        if (bitmap.isRecycled) {
            throw IllegalStateException("Bitmap is recycled")
        }
        if (bitmap.config == Bitmap.Config.HARDWARE) {
            throw IllegalStateException("Cannot read pixels from a HARDWARE Bitmap")
        }
    }

    fun validateBitmapWritable(bitmap: Bitmap) {
        if (bitmap.isRecycled) {
            throw IllegalStateException("Bitmap is recycled")
        }
        if (bitmap.config == Bitmap.Config.HARDWARE) {
            throw IllegalStateException("Cannot write pixels to a HARDWARE Bitmap")
        }
        if (!bitmap.isMutable) {
            throw NacreNoModificationAllowedError("Bitmap is immutable")
        }
    }
}

internal class AnimatedImageCoordinator(
    private val register: (Any) -> Unit,
    private val unregister: (Any) -> Unit,
) {
    private val subscriptions = IdentityHashMap<Any, MutableSet<String>>()

    fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (type != "animationstart" && type != "animationend") return false
        if (on) {
            val set = subscriptions.getOrPut(target) { LinkedHashSet() }
            val wasEmpty = set.isEmpty()
            set.add(type)
            if (wasEmpty) register(target)
        } else {
            val set = subscriptions[target] ?: return true
            set.remove(type)
            if (set.isEmpty()) {
                subscriptions.remove(target)
                unregister(target)
            }
        }
        return true
    }

    fun clearAll(): List<Any> {
        val all = subscriptions.keys.toList()
        subscriptions.clear()
        return all
    }

    companion object {
        fun repeatCountCode(value: Any?): Int {
            if (value == "infinite") return AnimatedImageDrawable.REPEAT_INFINITE
            if (value is Number) {
                val d = value.toDouble()
                if (!d.isFinite() || d != floor(d)) {
                    throw NacreTypeError("repeatCount must be a non-negative integer or 'infinite'")
                }
                if (d < 0) {
                    throw NacreRangeError("repeatCount must be non-negative or 'infinite', got $d")
                }
                if (d > Int.MAX_VALUE) {
                    throw NacreRangeError("repeatCount out of range")
                }
                return d.toInt()
            }
            throw NacreTypeError("repeatCount must be a non-negative integer or 'infinite'")
        }

        fun formatRepeatCount(count: Int): Any =
            if (count == AnimatedImageDrawable.REPEAT_INFINITE) "infinite" else count
    }
}

internal class ImageServices(
    private val app: Application,
    private val settle: Settle,
    private val invokeCallback: (Int, String) -> Unit,
    private val releaseCallback: (Int) -> Unit,
    private val bitmapLookup: (Long) -> Bitmap? = { null },
) {
    private class HeaderCapturedException(
        val width: Int,
        val height: Int,
        val mimeType: String,
        val isAnimated: Boolean,
        val colorSpaceName: String?,
    ) : RuntimeException()

    private val work: ExecutorService = Executors.newFixedThreadPool(2) { r ->
        Thread(r, "nacre.image").apply { isDaemon = true }
    }
    private val mainHandler by lazy(LazyThreadSafetyMode.NONE) { Handler(Looper.getMainLooper()) }

    private val callbacks = IdentityHashMap<AnimatedImageDrawable, Animatable2.AnimationCallback>()
    private val callbackIds = IdentityHashMap<AnimatedImageDrawable, Int>()

    private val coordinator = AnimatedImageCoordinator(
        register = { target ->
            val drawable = target as? AnimatedImageDrawable ?: return@AnimatedImageCoordinator
            if (callbacks.containsKey(drawable)) return@AnimatedImageCoordinator
            val cb = object : Animatable2.AnimationCallback() {
                override fun onAnimationStart(d: Drawable?) {
                    val cbId = callbackIds[drawable] ?: return
                    invokeCallback(cbId, """["animationstart"]""")
                }

                override fun onAnimationEnd(d: Drawable?) {
                    val cbId = callbackIds[drawable] ?: return
                    invokeCallback(cbId, """["animationend"]""")
                }
            }
            callbacks[drawable] = cb
            drawable.registerAnimationCallback(cb)
        },
        unregister = { target ->
            val drawable = target as? AnimatedImageDrawable ?: return@AnimatedImageCoordinator
            callbacks.remove(drawable)?.let { drawable.unregisterAnimationCallback(it) }
            callbackIds.remove(drawable)?.let { releaseCallback(it) }
        },
    )

    fun subscribeAnimated(drawable: AnimatedImageDrawable, type: String, on: Boolean, callbackId: Int): Boolean {
        if (on && callbackId > 0) {
            val prev = callbackIds[drawable]
            if (prev != null && prev != callbackId) releaseCallback(prev)
            callbackIds[drawable] = callbackId
        }
        return coordinator.subscribe(drawable, type, on)
    }

    private fun createDecoderSource(sourceArg: Any?, blob: NacreBlob?): ImageDecoder.Source {
        if (blob != null) {
            val copy = blob.data.copyOf()
            return ImageDecoder.createSource(ByteBuffer.wrap(copy))
        }
        val path = sourceArg as? String
            ?: throw NacreTypeError("AImageDecoder: source must be a string, Blob, ArrayBuffer, or ArrayBufferView")
        if (path.isEmpty()) throw NacreTypeError("AImageDecoder: source path must not be empty")
        val assetPrefix = FileSystemHelpers.ASSETS + "/"
        return when {
            path.startsWith(assetPrefix) -> {
                val rel = path.substring(assetPrefix.length).trimStart('/')
                ImageDecoder.createSource(app.assets, "${FileSystemHelpers.ASSET_ROOT}/$rel")
            }
            path.startsWith("/") -> ImageDecoder.createSource(File(path))
            else -> {
                val rel = path.trimStart('/')
                ImageDecoder.createSource(app.assets, "${FileSystemHelpers.ASSET_ROOT}/$rel")
            }
        }
    }

    private fun applyOptions(decoder: ImageDecoder, opts: ImageDecoderBridge.ParsedOptions) {
        opts.targetSize?.let { decoder.setTargetSize(it.width, it.height) }
        opts.targetSampleSize?.let { decoder.setTargetSampleSize(it) }
        opts.crop?.let { decoder.crop = Rect(it.left, it.top, it.right, it.bottom) }
        opts.allocator?.let { decoder.allocator = it }
        opts.memoryPolicy?.let { decoder.memorySizePolicy = it }
        opts.isMutableRequired?.let { decoder.isMutableRequired = it }
        opts.isUnpremultipliedRequired?.let { decoder.isUnpremultipliedRequired = it }
        opts.decodeAsAlphaMaskEnabled?.let { decoder.isDecodeAsAlphaMaskEnabled = it }
    }

    private fun rejectDecodeError(callId: Int, error: Throwable) {
        when (error) {
            is NacreTypeError -> settle.reject(callId, "TypeError", error.message ?: "TypeError")
            is NacreRangeError -> settle.reject(callId, "RangeError", error.message ?: "RangeError")
            is OutOfMemoryError -> settle.reject(callId, "RangeError", outOfMemoryText(error))
            is FileNotFoundException -> settle.reject(callId, "NotFoundError", error.message ?: "image source not found")
            is ImageDecoder.DecodeException -> settle.reject(callId, "EncodingError", error.message ?: "failed to decode image")
            is IllegalArgumentException -> settle.reject(callId, "RangeError", error.message ?: "invalid decode option")
            is IllegalStateException -> settle.reject(callId, "InvalidStateError", error.message ?: "invalid image state")
            is IOException -> settle.reject(callId, "NotFoundError", error.message ?: "failed to read image source")
            else -> settle.reject(callId, "OperationError", error.message ?: error.javaClass.simpleName)
        }
    }

    fun decodeHeader(sourceArg: Any?, blob: NacreBlob?, callId: Int) {
        val src = try {
            createDecoderSource(sourceArg, blob)
        } catch (t: Throwable) {
            rejectDecodeError(callId, t)
            return
        }
        work.execute {
            try {
                ImageDecoder.decodeBitmap(src) { _, info, _ ->
                    throw HeaderCapturedException(
                        width = info.size.width,
                        height = info.size.height,
                        mimeType = info.mimeType,
                        isAnimated = info.isAnimated,
                        colorSpaceName = info.colorSpace?.name,
                    )
                }
                settle.reject(callId, "EncodingError", "failed to read image header")
            } catch (captured: HeaderCapturedException) {
                val out = JSONObject()
                    .put("width", captured.width)
                    .put("height", captured.height)
                    .put("mimeType", captured.mimeType)
                    .put("isAnimated", captured.isAnimated)
                if (captured.colorSpaceName != null) {
                    out.put("colorSpaceName", captured.colorSpaceName)
                } else {
                    out.put("colorSpaceName", JSONObject.NULL)
                }
                settle.json(callId, out.toString())
            } catch (t: Throwable) {
                rejectDecodeError(callId, t)
            }
        }
    }

    fun decodeBitmap(sourceArg: Any?, blob: NacreBlob?, optionsJson: String, callId: Int) {
        val opts = try {
            ImageDecoderBridge.parseOptions(optionsJson)
        } catch (t: Throwable) {
            rejectDecodeError(callId, t)
            return
        }
        val src = try {
            createDecoderSource(sourceArg, blob)
        } catch (t: Throwable) {
            rejectDecodeError(callId, t)
            return
        }
        work.execute {
            try {
                val bmp = ImageDecoder.decodeBitmap(src) { decoder, _, _ ->
                    applyOptions(decoder, opts)
                }
                settle.obj(callId, bmp)
            } catch (t: Throwable) {
                rejectDecodeError(callId, t)
            }
        }
    }

    fun decodeDrawable(sourceArg: Any?, blob: NacreBlob?, optionsJson: String, callId: Int) {
        val opts = try {
            ImageDecoderBridge.parseOptions(optionsJson)
        } catch (t: Throwable) {
            rejectDecodeError(callId, t)
            return
        }
        val src = try {
            createDecoderSource(sourceArg, blob)
        } catch (t: Throwable) {
            rejectDecodeError(callId, t)
            return
        }
        work.execute {
            try {
                val drawable = ImageDecoder.decodeDrawable(src) { decoder, _, _ ->
                    applyOptions(decoder, opts)
                }
                settle.obj(callId, drawable)
            } catch (t: Throwable) {
                rejectDecodeError(callId, t)
            }
        }
    }

    fun bitmapGetPixels(
        bitmapId: Long,
        hasRect: Boolean,
        rx: Int,
        ry: Int,
        rw: Int,
        rh: Int,
        callId: Int,
    ) {
        val bmp = bitmapLookup(bitmapId)
        if (bmp == null) {
            settle.reject(callId, "InvalidStateError", "Bitmap is not valid or has been collected")
            return
        }
        bitmapGetPixels(bmp, hasRect, rx, ry, rw, rh, callId)
    }

    fun bitmapGetPixels(
        bitmap: Bitmap,
        hasRect: Boolean,
        rx: Int,
        ry: Int,
        rw: Int,
        rh: Int,
        callId: Int,
    ) {
        try {
            BitmapPixelCodec.validateBitmapReadable(bitmap)
            val x = if (hasRect) rx else 0
            val y = if (hasRect) ry else 0
            val w = if (hasRect) rw else bitmap.width
            val h = if (hasRect) rh else bitmap.height
            BitmapPixelCodec.validateRect(bitmap.width, bitmap.height, x, y, w, h)
            val argb = IntArray(w * h)
            bitmap.getPixels(argb, 0, w, x, y, w, h)
            work.execute {
                try {
                    settle.bytes(callId, BitmapPixelCodec.argbToRgbaBytes(argb))
                } catch (e: OutOfMemoryError) {
                    settle.reject(callId, "RangeError", outOfMemoryText(e))
                } catch (t: Throwable) {
                    rejectDecodeError(callId, t)
                }
            }
        } catch (e: NacreRangeError) {
            settle.reject(callId, "RangeError", e.message ?: "RangeError")
        } catch (e: IllegalStateException) {
            settle.reject(callId, "InvalidStateError", e.message ?: "Bitmap is in an invalid state")
        } catch (e: OutOfMemoryError) {
            settle.reject(callId, "RangeError", outOfMemoryText(e))
        } catch (t: Throwable) {
            rejectDecodeError(callId, t)
        }
    }

    fun bitmapSetPixels(
        bitmapId: Long,
        rgba: ByteArray,
        hasRect: Boolean,
        rx: Int,
        ry: Int,
        rw: Int,
        rh: Int,
        callId: Int,
    ) {
        val bmp = bitmapLookup(bitmapId)
        if (bmp == null) {
            settle.reject(callId, "InvalidStateError", "Bitmap is not valid or has been collected")
            return
        }
        bitmapSetPixels(bmp, rgba, hasRect, rx, ry, rw, rh, callId)
    }

    fun bitmapSetPixels(
        bitmap: Bitmap,
        rgba: ByteArray,
        hasRect: Boolean,
        rx: Int,
        ry: Int,
        rw: Int,
        rh: Int,
        callId: Int,
    ) {
        try {
            BitmapPixelCodec.validateBitmapWritable(bitmap)
            val x = if (hasRect) rx else 0
            val y = if (hasRect) ry else 0
            val w = if (hasRect) rw else bitmap.width
            val h = if (hasRect) rh else bitmap.height
            BitmapPixelCodec.validateRect(bitmap.width, bitmap.height, x, y, w, h)
            val expectedBytes = w.toLong() * h.toLong() * 4L
            if (rgba.size.toLong() != expectedBytes) {
                throw NacreRangeError(
                    "setPixels: expected $expectedBytes bytes for ${w}x${h} rect, got ${rgba.size}",
                )
            }
            val dataCopy = rgba.copyOf()
            work.execute {
                try {
                    val argb = BitmapPixelCodec.rgbaBytesToArgb(dataCopy)
                    mainHandler.post {
                        try {
                            BitmapPixelCodec.validateBitmapWritable(bitmap)
                            bitmap.setPixels(argb, 0, w, x, y, w, h)
                            settle.json(callId, "null")
                        } catch (e: NacreNoModificationAllowedError) {
                            settle.reject(callId, "NoModificationAllowedError", e.message ?: "Bitmap is immutable")
                        } catch (e: IllegalStateException) {
                            settle.reject(callId, "InvalidStateError", e.message ?: "Bitmap is in an invalid state")
                        } catch (t: Throwable) {
                            rejectDecodeError(callId, t)
                        }
                    }
                } catch (e: OutOfMemoryError) {
                    settle.reject(callId, "RangeError", outOfMemoryText(e))
                } catch (t: Throwable) {
                    rejectDecodeError(callId, t)
                }
            }
        } catch (e: NacreRangeError) {
            settle.reject(callId, "RangeError", e.message ?: "RangeError")
        } catch (e: NacreNoModificationAllowedError) {
            settle.reject(callId, "NoModificationAllowedError", e.message ?: "Bitmap is immutable")
        } catch (e: IllegalStateException) {
            settle.reject(callId, "InvalidStateError", e.message ?: "Bitmap is in an invalid state")
        } catch (e: OutOfMemoryError) {
            settle.reject(callId, "RangeError", outOfMemoryText(e))
        } catch (t: Throwable) {
            rejectDecodeError(callId, t)
        }
    }

    fun close() {
        for (target in coordinator.clearAll()) {
            val drawable = target as? AnimatedImageDrawable ?: continue
            callbacks.remove(drawable)?.let { drawable.unregisterAnimationCallback(it) }
            callbackIds.remove(drawable)?.let { releaseCallback(it) }
        }
        work.shutdownNow()
    }
}
