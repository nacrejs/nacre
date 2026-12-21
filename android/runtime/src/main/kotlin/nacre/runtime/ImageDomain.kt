// The image group: decoding (Java's ImageDecoder), Bitmap, BitmapDrawable, AnimatedImageDrawable,
// ImageView. The JS side is in builtin/parts/34-image.js.
//
// Following the general rules for binding classes:
// - Bitmap and animated images are value objects; reads and writes go straight to the native
//   object.
// - BitmapDrawable keeps its state only in JS; each time it is used on an attached view, JS has
//   this side build one for that activity (a "place"). Each place of an animated image is an
//   AnimatedImagePlace (see that file).
// - Java does not tell the views that show a bitmap when its pixels change (the developer calls
//   invalidate()). Here each place is remembered with its bitmap, and after setPixel, eraseColor
//   and setPixels every place of that bitmap is told to redraw, so the screen follows the pixels.
// - JS is the source of truth for ImageView's state; this side only sets it and does not read back.
//
// Decoding, encoding (compress) and reading / writing many pixels (getPixels, setPixels) are done on
// background threads (Java does them synchronously, and doing it to a large image on the main
// thread stalls it) and settled with settle when done. Exceptions thrown by Java itself
// (DecodeException, FileNotFoundException...) reject with the exception's simple class name.
// Values arrive already in the units native wants (lengths in pixels, colors as unsigned ARGB
// integers); JS has checked them once, this side only validates.
package nacre.runtime

import android.content.res.Resources
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.graphics.PorterDuff
import android.graphics.Rect
import android.graphics.Shader
import android.graphics.drawable.Animatable2
import android.graphics.drawable.AnimatedImageDrawable
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.widget.ImageView
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.lang.ref.WeakReference
import java.nio.ByteBuffer
import java.util.IdentityHashMap
import java.util.WeakHashMap
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

// Shared with DrawingDomain so Canvas edits also invalidate every active BitmapDrawable showing
// that Bitmap on the main thread.
internal object BitmapPlaces {
    private val placesOf = WeakHashMap<Bitmap, MutableList<WeakReference<BitmapDrawable>>>()

    fun remember(bitmap: Bitmap, place: BitmapDrawable) {
        val places = placesOf.getOrPut(bitmap) { mutableListOf() }
        places.removeAll { it.get() == null }
        places.add(WeakReference(place))
    }

    // invalidateSelf goes up the drawable's callbacks (a RippleDrawable holding it, then the view),
    // so the place is redrawn wherever it is drawn. A place no view uses any more has no callback,
    // and nothing happens
    fun redraw(bitmap: Bitmap) {
        val places = placesOf[bitmap] ?: return
        places.removeAll { it.get() == null }
        for (place in places) place.get()?.invalidateSelf()
    }
}

internal class ImageDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        // The decoding source: one is built per decode and thrown away after use, never handed to
        // JS (JS gives a path or bytes directly)
        ImageDecoder.Source::class.java to "@imageSource",
        Bitmap::class.java to "Bitmap",
        BitmapDrawable::class.java to "BitmapDrawable",
        AnimatedImageDrawable::class.java to "AnimatedImageDrawable",
        // One place of an animated image, only for JS's native stand-in
        AnimatedImagePlace::class.java to "@animatedImagePlace",
        ImageView::class.java to "ImageView",
    )

    // Threads used for decoding, encoding and the pixel calls. Two: several images can be worked on
    // at once without taking all the cores at a time
    private val decoders: ExecutorService = Executors.newFixedThreadPool(2) { r ->
        Thread(r, "nacre.image.decode").apply { isDaemon = true }
    }

    override fun close() {
        decoders.shutdownNow()
    }

    private val main = Handler(Looper.getMainLooper())

    // ---- Redrawing after the pixels change ----

    private fun remember(bitmap: Bitmap, place: BitmapDrawable) = BitmapPlaces.remember(bitmap, place)

    private fun redraw(bitmap: Bitmap) = BitmapPlaces.redraw(bitmap)

    // ---- Enums ----

    private val allocators = EnumTable(
        "default" to ImageDecoder.ALLOCATOR_DEFAULT,
        "software" to ImageDecoder.ALLOCATOR_SOFTWARE,
        "sharedMemory" to ImageDecoder.ALLOCATOR_SHARED_MEMORY,
        "hardware" to ImageDecoder.ALLOCATOR_HARDWARE)

    private val memoryPolicies = EnumTable(
        "lowRam" to ImageDecoder.MEMORY_POLICY_LOW_RAM,
        "default" to ImageDecoder.MEMORY_POLICY_DEFAULT)

    private val scaleTypes = EnumTable(
        "matrix" to ImageView.ScaleType.MATRIX,
        "fitXY" to ImageView.ScaleType.FIT_XY,
        "fitStart" to ImageView.ScaleType.FIT_START,
        "fitCenter" to ImageView.ScaleType.FIT_CENTER,
        "fitEnd" to ImageView.ScaleType.FIT_END,
        "center" to ImageView.ScaleType.CENTER,
        "centerCrop" to ImageView.ScaleType.CENTER_CROP,
        "centerInside" to ImageView.ScaleType.CENTER_INSIDE)

    // Shader.TileMode. DECAL only exists from API 31; on 11 it is not in the table (written in JS
    // it is an unknown name)
    private val tileModes: EnumTable<Shader.TileMode> =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            EnumTable("clamp" to Shader.TileMode.CLAMP, "repeat" to Shader.TileMode.REPEAT,
                      "mirror" to Shader.TileMode.MIRROR, "decal" to Shader.TileMode.DECAL)
        } else {
            EnumTable("clamp" to Shader.TileMode.CLAMP, "repeat" to Shader.TileMode.REPEAT,
                      "mirror" to Shader.TileMode.MIRROR)
        }

    // PorterDuff.Mode: underscores removed and converted to camel case (SRC_ATOP -> srcAtop), in
    // Java's order
    private val porterDuffModes = EnumTable(*PorterDuff.Mode.values().map { camel(it.name) to it }.toTypedArray())

    // The sentinel for AnimatedImageDrawable.repeatCount: play forever
    private val repeatCounts = EnumTable("infinite" to AnimatedImageDrawable.REPEAT_INFINITE)

    // Bitmap.Config, for the arguments of createBitmap({ width, height, config }) and copy(). Reading
    // bitmap.config uses camel() on the name directly. RGBA_1010102 only exists from API 33
    private val configs: EnumTable<Bitmap.Config> =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            EnumTable("alpha8" to Bitmap.Config.ALPHA_8, "rgb565" to Bitmap.Config.RGB_565,
                      "argb4444" to Bitmap.Config.ARGB_4444, "argb8888" to Bitmap.Config.ARGB_8888,
                      "rgbaF16" to Bitmap.Config.RGBA_F16, "hardware" to Bitmap.Config.HARDWARE,
                      "rgba1010102" to Bitmap.Config.RGBA_1010102)
        } else {
            EnumTable("alpha8" to Bitmap.Config.ALPHA_8, "rgb565" to Bitmap.Config.RGB_565,
                      "argb4444" to Bitmap.Config.ARGB_4444, "argb8888" to Bitmap.Config.ARGB_8888,
                      "rgbaF16" to Bitmap.Config.RGBA_F16, "hardware" to Bitmap.Config.HARDWARE)
        }

    // Bitmap.CompressFormat, without the deprecated WEBP
    private val compressFormats = EnumTable(
        "jpeg" to Bitmap.CompressFormat.JPEG,
        "png" to Bitmap.CompressFormat.PNG,
        "webpLossy" to Bitmap.CompressFormat.WEBP_LOSSY,
        "webpLossless" to Bitmap.CompressFormat.WEBP_LOSSLESS)

    // The names are handed to JS (fetched once at startup), and misspelled names are caught on the
    // spot in JS. Table names must be unique across all domains
    override val enums: Map<String, EnumTable<*>> = mapOf(
        "imageAllocator" to allocators,
        "imageMemoryPolicy" to memoryPolicies,
        "scaleType" to scaleTypes,
        "bitmapTileMode" to tileModes,
        "porterDuffMode" to porterDuffModes,
        "repeatCount" to repeatCounts,
        "bitmapConfig" to configs,
        "bitmapCompressFormat" to compressFormats,
    )

    // ---- Value validation (JS has already converted per Web IDL and checked ranges) ----

    private fun int(v: Any?, what: String): Int =
        (v as? Double)?.toInt() ?: throw NacreTypeError("$what must be a number")

    private fun bool(v: Any?, what: String): Boolean =
        v as? Boolean ?: throw NacreTypeError("$what must be a boolean")

    private fun color(v: Any?, what: String): Int {
        val d = v as? Double ?: throw NacreTypeError("$what must be a color")
        if (d < 0 || d > 0xFFFFFFFFL.toDouble() || d != Math.floor(d)) throw NacreTypeError("$what must be a color")
        return d.toLong().toInt()
    }

    private fun quote(s: String): String = JSONObject.quote(s)

    private fun argb(c: Int): String = (c.toLong() and 0xFFFFFFFFL).toString()

    // ---- Constructing objects ----

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? = when (className) {
        // Source: a Blob, or a path in assets/ (using the App's assets, not an activity's). The
        // path is only opened when decoding, so a missing file is rejected at decode time
        "@imageSource" -> {
            val blob = objects.getOrNull(0) as? NacreBlob
            val path = args.getOrNull(0) as? String
            when {
                blob != null -> ImageDecoder.createSource(ByteBuffer.wrap(blob.data))
                path != null -> ImageDecoder.createSource(host.app.assets, "$PROJECT_ASSETS/$path")
                else -> throw NacreTypeError("AImageDecoder: expected a Blob or a path")
            }
        }
        // A place: Resources is not used (no activity is borrowed); the density is that of the
        // activity JS passed (dpi). If the bitmap was recycled nothing is drawn: a detached view
        // re-attached after its bitmap was recycled ends up here
        "BitmapDrawable" -> {
            val o = objects.getOrNull(0)
            if (o != null && o !is Bitmap) throw NacreTypeError("BitmapDrawable: argument 1 must be a Bitmap")
            val bitmap = (o as Bitmap?)?.takeUnless { it.isRecycled }
            BitmapDrawable(null as Resources?, bitmap).apply {
                setTargetDensity(int(args.getOrNull(1), "density"))
                if (bitmap != null) remember(bitmap, this)
            }
        }
        "@animatedImagePlace" -> AnimatedImagePlace(
            objects.getOrNull(0) as? AnimatedImageDrawable
                ?: throw NacreTypeError("AnimatedImageDrawable: argument 1 must be an AnimatedImageDrawable"))
        "ImageView" -> ImageView(
            objects.getOrNull(0) as? android.content.Context
                ?: throw NacreTypeError("ImageView: argument 1 must be a Context"))
        // Bitmap and AnimatedImageDrawable are only created by decoding and class methods
        else -> throw NacreTypeError("Illegal constructor: $className cannot be constructed")
    }

    // ---- Reading properties: of value objects ----

    override fun read(target: Any, name: String): String? = when (target) {
        is Bitmap -> readBitmap(target, name)
        is AnimatedImageDrawable -> readAnimated(target, name)
        else -> null
    }

    private fun readBitmap(b: Bitmap, name: String): String? = when (name) {
        "width" -> b.width.toString()
        "height" -> b.height.toString()
        "config" -> b.config?.let { quote(camel(it.name)) } ?: "null"
        "density" -> if (b.density == Bitmap.DENSITY_NONE) "null" else b.density.toString()
        "byteCount" -> b.byteCount.toString()
        "allocationByteCount" -> b.allocationByteCount.toString()
        "isMutable" -> b.isMutable.toString()
        "isPremultiplied" -> b.isPremultiplied.toString()
        "hasAlpha" -> b.hasAlpha().toString()
        "isRecycled" -> b.isRecycled.toString()
        // The fields JS uses to check arguments, read in one go
        "@info" -> JSONObject()
            .put("width", b.width)
            .put("height", b.height)
            .put("config", b.config?.let { camel(it.name) } ?: JSONObject.NULL)
            .put("isRecycled", b.isRecycled)
            .put("isMutable", b.isMutable)
            .toString()
        else -> null
    }

    private fun readAnimated(d: AnimatedImageDrawable, name: String): String? = when (name) {
        "repeatCount" -> repeatCounts.name(d.repeatCount)?.let(::quote) ?: d.repeatCount.toString()
        "isRunning" -> d.isRunning.toString()
        else -> null
    }

    // ---- Writing properties ----

    override fun write(target: Any, name: String, value: Any?): Boolean {
        when {
            target is Bitmap && name == "density" ->
                target.density = if (value == null) Bitmap.DENSITY_NONE else int(value, name)
            // null means no tiling
            target is BitmapDrawable && name == "tileModeX" ->
                target.tileModeX = value?.let { tileModes.forArgument(name, it) }
            target is BitmapDrawable && name == "tileModeY" ->
                target.tileModeY = value?.let { tileModes.forArgument(name, it) }
            target is BitmapDrawable && name == "isFilterBitmap" -> target.isFilterBitmap = bool(value, name)
            target is AnimatedImageDrawable && name == "repeatCount" ->
                target.repeatCount = if (value is String) repeatCounts.forArgument(name, value) else int(value, name)
            target is ImageView -> return writeImageView(target, name, value)
            else -> return false
        }
        return true
    }

    private fun writeImageView(v: ImageView, name: String, value: Any?): Boolean {
        when (name) {
            "scaleType" -> v.scaleType = scaleTypes.forArgument(name, value)
            "adjustViewBounds" -> v.adjustViewBounds = bool(value, name)
            // Pixels; null means no limit
            "maxWidth" -> v.maxWidth = if (value == null) Int.MAX_VALUE else int(value, name)
            "maxHeight" -> v.maxHeight = if (value == null) Int.MAX_VALUE else int(value, name)
            // 0–255
            "imageAlpha" -> v.imageAlpha = int(value, name)
            "cropToPadding" -> v.cropToPadding = bool(value, name)
            else -> return false
        }
        return true
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        when {
            target is Bitmap && name == "getPixel" ->
                return argb(target.getPixel(int(args.getOrNull(0), name), int(args.getOrNull(1), name)))
            target is Bitmap && name == "recycle" -> target.recycle()
            // Colors are not premultiplied (Java premultiplies them for a premultiplied bitmap)
            target is Bitmap && name == "setPixel" -> {
                target.setPixel(int(args.getOrNull(0), name), int(args.getOrNull(1), name), color(args.getOrNull(2), name))
                redraw(target)
            }
            target is Bitmap && name == "eraseColor" -> {
                target.eraseColor(color(args.getOrNull(0), name))
                redraw(target)
            }
            target is AnimatedImageDrawable && name == "start" -> target.start()
            target is AnimatedImageDrawable && name == "stop" -> target.stop()
            // drawable is the place JS built in this activity
            target is ImageView && name == "setImageDrawable" -> {
                val o = objects.getOrNull(0)
                if (o != null && o !is Drawable) throw NacreTypeError("setImageDrawable: argument 1 must be a Drawable")
                target.setImageDrawable(o as Drawable?)
            }
            // Tint: color and blend mode; a null color removes it
            target is ImageView && name == "@colorFilter" -> {
                val c = args.getOrNull(0)
                if (c == null) target.clearColorFilter()
                else target.setColorFilter(color(c, "colorFilter"), porterDuffModes.forArgument("mode", args.getOrNull(1)))
            }
            else -> return null
        }
        return "null"
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? = when {
        // The two Bitmap class methods cross the bridge on the source bitmap (Java may return the
        // source bitmap as is, and the same object must get the same wrapper)
        target is Bitmap && name == "createScaledBitmap" -> Bitmap.createScaledBitmap(
            target, int(args.getOrNull(0), name), int(args.getOrNull(1), name), bool(args.getOrNull(2), name))
        target is Bitmap && name == "createBitmap" -> Bitmap.createBitmap(
            target, int(args.getOrNull(0), name), int(args.getOrNull(1), name),
            int(args.getOrNull(2), name), int(args.getOrNull(3), name))
        // Java returns null when the memory cannot be allocated
        target is Bitmap && name == "copy" ->
            target.copy(configs.forArgument("config", args.getOrNull(0)), bool(args.getOrNull(1), name))
                ?: throw OutOfMemoryError("cannot allocate the copy")
        else -> NOT_MINE
    }

    // A blank bitmap: all transparent, mutable. Java throws for 'hardware'; JS rejects it first
    override fun classCallObject(className: String, name: String, args: List<*>, objects: List<Any?>): Any? =
        if (className == "Bitmap" && name == "createBitmap") {
            Bitmap.createBitmap(int(args.getOrNull(0), name), int(args.getOrNull(1), name),
                                configs.forArgument("config", args.getOrNull(2)))
        } else {
            NOT_MINE
        }

    // ---- Decoding: done in the background, settled through a Promise ----

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target is Bitmap) return bitmapAsync(target, name, args, objects, callId)
        if (target !is ImageDecoder.Source) return false
        when (name) {
            "decodeHeader" -> decoders.execute { settleFailures(callId) { decodeHeader(target, callId) } }
            "decodeBitmap", "decodeDrawable" -> {
                // The settings are fully validated here first (on the main thread). Throwing inside
                // an async call would leave the Promise hanging, so it rejects by itself
                val settings = try {
                    Settings.from(args.getOrNull(0) as? Map<*, *>, this)
                } catch (e: NacreTypeError) {
                    host.settle.reject(callId, "TypeError", e.message ?: "")
                    return true
                }
                decoders.execute {
                    settleFailures(callId) {
                        val listener = ImageDecoder.OnHeaderDecodedListener { decoder, _, _ -> settings.apply(decoder) }
                        val result: Any = if (name == "decodeBitmap") {
                            ImageDecoder.decodeBitmap(target, listener)
                        } else {
                            // A still image returns the decoded bitmap, and JS wraps it in its own
                            // BitmapDrawable (state kept only in JS)
                            when (val d = ImageDecoder.decodeDrawable(target, listener)) {
                                is AnimatedImageDrawable -> d
                                is BitmapDrawable -> d.bitmap
                                else -> throw NacreTypeError("decodeDrawable: ${d.javaClass.simpleName} is not supported")
                            }
                        }
                        host.settle.obj(callId, result)
                    }
                }
            }
            else -> return false
        }
        return true
    }

    // Header only: as soon as the ImageInfo is available, abort by throwing our own exception,
    // without decoding a single pixel. ImageInfo cannot be used after the callback returns, so it
    // is copied into JSON on the spot
    private class HeaderOnly(val json: String) : RuntimeException()

    private fun decodeHeader(source: ImageDecoder.Source, callId: Int) {
        try {
            ImageDecoder.decodeDrawable(source) { _, info, _ ->
                throw HeaderOnly(JSONObject()
                    .put("width", info.size.width)
                    .put("height", info.size.height)
                    .put("mimeType", info.mimeType)
                    .put("isAnimated", info.isAnimated)
                    .toString())
            }
            throw IllegalStateException("decodeHeader: the header listener was not called")
        } catch (header: HeaderOnly) {
            host.settle.json(callId, header.json)
        }
    }

    // ---- Bitmap: encoding and the pixel calls, done in the background ----
    //
    // JS has checked everything (the area is inside the bitmap, the data's length, the bitmap is
    // not recycled, not 'hardware' for the pixel calls, mutable for setPixels) and does not let the
    // bitmap be recycled until the Promise settles. Arguments are still validated here; a bad one
    // rejects (throwing would leave the Promise hanging)

    private fun bitmapAsync(b: Bitmap, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        when (name) {
            "getPixels", "setPixels" -> {
                val area = try {
                    IntArray(4) { int(args.getOrNull(it), name) }
                } catch (e: NacreTypeError) {
                    host.settle.reject(callId, "TypeError", e.message ?: "")
                    return true
                }
                if (name == "getPixels") {
                    decoders.execute { settleFailures(callId) { host.settle.bytes(callId, readPixels(b, area)) } }
                } else {
                    // The fifth argument: a Blob JS made from the data at the call
                    val data = (objects.getOrNull(4) as? NacreBlob)?.data
                    if (data == null || data.size != area[2] * area[3] * 4) {
                        host.settle.reject(callId, "TypeError", "setPixels: the data does not match the area")
                        return true
                    }
                    decoders.execute {
                        settleFailures(callId) {
                            writePixels(b, area, data)
                            // The views showing it are told on the main thread, before the Promise
                            // resolves: the frame after it resolves shows the new pixels
                            main.post {
                                redraw(b)
                                host.settle.json(callId, "null")
                            }
                        }
                    }
                }
            }
            "compress" -> {
                val format: Bitmap.CompressFormat
                val quality: Int
                try {
                    format = compressFormats.forArgument("format", args.getOrNull(0))
                    quality = int(args.getOrNull(1), "quality")
                } catch (e: NacreTypeError) {
                    host.settle.reject(callId, "TypeError", e.message ?: "")
                    return true
                }
                // The pixels at the call are encoded: a mutable bitmap is copied here, on the main
                // thread, so changes made after the call do not reach the file. An immutable one
                // cannot change and is encoded as is
                val source = if (b.isMutable) {
                    try {
                        b.copy(b.config ?: Bitmap.Config.ARGB_8888, false)
                    } catch (e: OutOfMemoryError) {
                        null
                    } ?: run {
                        host.settle.reject(callId, "RangeError", "out of memory: cannot copy the bitmap to encode it")
                        return true
                    }
                } else {
                    b
                }
                decoders.execute {
                    settleFailures(callId) {
                        val out = ByteArrayOutputStream()
                        val done = try {
                            source.compress(format, quality, out)
                        } finally {
                            if (source !== b) source.recycle()
                        }
                        if (done) {
                            host.settle.obj(callId, NacreBlob(out.toByteArray(), mimeTypeOf(format)))
                        } else {
                            host.settle.reject(callId, "EncodingError", "compress: the bitmap could not be encoded")
                        }
                    }
                }
            }
            else -> return false
        }
        return true
    }

    private fun mimeTypeOf(format: Bitmap.CompressFormat): String = when (format) {
        Bitmap.CompressFormat.JPEG -> "image/jpeg"
        Bitmap.CompressFormat.PNG -> "image/png"
        else -> "image/webp"
    }

    // Java's getPixels / setPixels take colors as ARGB integers, not premultiplied, in sRGB; JS gets
    // and gives RGBA bytes in the same space (like the Web's ImageData.data). The work is done some
    // rows at a time, so only the bytes JS gets take the whole image's memory
    private fun rowsPerChunk(width: Int): Int = maxOf(1, (1 shl 20) / width)

    private fun readPixels(b: Bitmap, area: IntArray): ByteArray {
        val (x, y, w, h) = area
        val out = ByteArray(w * h * 4)
        val rows = minOf(h, rowsPerChunk(w))
        val colors = IntArray(w * rows)
        var o = 0
        var row = 0
        while (row < h) {
            val n = minOf(rows, h - row)
            b.getPixels(colors, 0, w, x, y + row, w, n)
            for (i in 0 until w * n) {
                val c = colors[i]
                out[o] = (c shr 16).toByte()
                out[o + 1] = (c shr 8).toByte()
                out[o + 2] = c.toByte()
                out[o + 3] = (c ushr 24).toByte()
                o += 4
            }
            row += n
        }
        return out
    }

    private fun writePixels(b: Bitmap, area: IntArray, data: ByteArray) {
        val (x, y, w, h) = area
        val rows = minOf(h, rowsPerChunk(w))
        val colors = IntArray(w * rows)
        var o = 0
        var row = 0
        while (row < h) {
            val n = minOf(rows, h - row)
            for (i in 0 until w * n) {
                colors[i] = ((data[o + 3].toInt() and 0xFF) shl 24) or
                    ((data[o].toInt() and 0xFF) shl 16) or
                    ((data[o + 1].toInt() and 0xFF) shl 8) or
                    (data[o + 2].toInt() and 0xFF)
                o += 4
            }
            b.setPixels(colors, 0, w, x, y + row, w, n)
            row += n
        }
    }

    private inline fun settleFailures(callId: Int, block: () -> Unit) {
        try {
            block()
        } catch (e: NacreTypeError) {
            host.settle.reject(callId, "TypeError", e.message ?: "")
        } catch (e: OutOfMemoryError) {
            host.settle.reject(callId, "RangeError", outOfMemoryText(e))
        } catch (e: Throwable) {
            host.settle.reject(callId, e.javaClass.simpleName, e.message ?: "")
        }
    }

    // Decoding settings: the set... calls in OnHeaderDecodedListener, written by JS as one object
    // (JS does not implement Java interfaces). Sizes are pixels; crop is [x, y, width, height]
    private class Settings(
        val targetSize: IntArray?, val targetSampleSize: Int?, val crop: Rect?, val allocator: Int?,
        val mutableRequired: Boolean?, val unpremultipliedRequired: Boolean?, val memorySizePolicy: Int?,
        val decodeAsAlphaMaskEnabled: Boolean?,
    ) {
        fun apply(d: ImageDecoder) {
            targetSize?.let { d.setTargetSize(it[0], it[1]) }
            targetSampleSize?.let { d.setTargetSampleSize(it) }
            crop?.let { d.crop = it }
            allocator?.let { d.allocator = it }
            mutableRequired?.let { d.isMutableRequired = it }
            unpremultipliedRequired?.let { d.isUnpremultipliedRequired = it }
            memorySizePolicy?.let { d.memorySizePolicy = it }
            decodeAsAlphaMaskEnabled?.let { d.isDecodeAsAlphaMaskEnabled = it }
        }

        companion object {
            fun from(map: Map<*, *>?, domain: ImageDomain): Settings {
                if (map == null) return Settings(null, null, null, null, null, null, null, null)
                fun ints(key: String, n: Int): IntArray? {
                    val v = map[key] ?: return null
                    val list = v as? List<*> ?: throw NacreTypeError("$key must be an object")
                    if (list.size != n) throw NacreTypeError("$key must be an object")
                    return IntArray(n) { domain.int(list[it], key) }
                }
                fun boolOf(key: String) = map[key]?.let { domain.bool(it, key) }
                val crop = ints("crop", 4)?.let { Rect(it[0], it[1], it[0] + it[2], it[1] + it[3]) }
                return Settings(
                    targetSize = ints("targetSize", 2),
                    targetSampleSize = map["targetSampleSize"]?.let { domain.int(it, "targetSampleSize") },
                    crop = crop,
                    allocator = map["allocator"]?.let { domain.allocators.forArgument("allocator", it) },
                    mutableRequired = boolOf("mutableRequired"),
                    unpremultipliedRequired = boolOf("unpremultipliedRequired"),
                    memorySizePolicy = map["memorySizePolicy"]?.let {
                        domain.memoryPolicies.forArgument("memorySizePolicy", it)
                    },
                    decodeAsAlphaMaskEnabled = boolOf("decodeAsAlphaMaskEnabled"),
                )
            }
        }
    }

    // ---- Class-level methods ----

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? =
        if (className == "AImageDecoder" && name == "isMimeTypeSupported") {
            val mime = args.getOrNull(0) as? String ?: throw NacreTypeError("isMimeTypeSupported: expected a string")
            ImageDecoder.isMimeTypeSupported(mime).toString()
        } else {
            null
        }

    // ---- Animated image events: the callback is only installed when someone subscribes ----

    private class Watch(val callback: Animatable2.AnimationCallback, val types: MutableSet<String>)
    private val watches = IdentityHashMap<AnimatedImageDrawable, Watch>()

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val d = target as? AnimatedImageDrawable ?: return false
        if (type != "animationstart" && type != "animationend") return false
        if (on) {
            val watch = watches.getOrPut(d) {
                // The callback receives the Drawable itself, not an id: the wrapper may have been
                // collected and is rebuilt when dispatching
                val callback = object : Animatable2.AnimationCallback() {
                    override fun onAnimationStart(drawable: Drawable) = emit(drawable, "animationstart")
                    override fun onAnimationEnd(drawable: Drawable) = emit(drawable, "animationend")
                }
                d.registerAnimationCallback(callback)
                Watch(callback, HashSet())
            }
            watch.types.add(type)
        } else {
            val watch = watches[d] ?: return true
            watch.types.remove(type)
            if (watch.types.isEmpty()) {
                d.unregisterAnimationCallback(watch.callback)
                watches.remove(d)
            }
        }
        return true
    }

    private fun emit(drawable: Drawable, type: String) {
        val d = drawable as? AnimatedImageDrawable ?: return
        if (watches[d]?.types?.contains(type) == true) host.emitter.plain(d, type)
    }

    companion object {
        // Location of the project's assets/ in the package (same as the text group's
        // Typeface.createFromAsset; the CLI copies them here, see js.assetsTo in
        // packages/android/nacre-android.json)
        const val PROJECT_ASSETS = "app"

        // ARGB_8888 -> argb8888, RGBA_F16 -> rgbaF16, SRC_ATOP -> srcAtop: first segment lowercase,
        // every following segment capitalized
        fun camel(name: String): String = name.split('_').mapIndexed { i, part ->
            if (i == 0) part.lowercase() else part.lowercase().replaceFirstChar { it.uppercase() }
        }.joinToString("")
    }
}
