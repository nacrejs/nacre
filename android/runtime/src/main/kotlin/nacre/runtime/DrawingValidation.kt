// Drawing enum tables, finite-number guards, and Android 0..100 bitmap compression helpers.
package nacre.runtime

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.PorterDuff
import android.graphics.Shader
import android.os.Build
import java.io.ByteArrayOutputStream

internal object DrawingEnums {
    val tileModes: EnumTable<Shader.TileMode> = run {
        val entries = mutableListOf(
            "clamp" to Shader.TileMode.CLAMP,
            "repeat" to Shader.TileMode.REPEAT,
            "mirror" to Shader.TileMode.MIRROR,
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            entries += "decal" to Shader.TileMode.DECAL
        }
        EnumTable(*entries.toTypedArray())
    }

    val porterDuffModes: EnumTable<PorterDuff.Mode> = EnumTable(
        *PorterDuff.Mode.values().map { EnumTable.camel(it.name) to it }.toTypedArray(),
    )

    val bitmapCompressFormats: EnumTable<Bitmap.CompressFormat> = EnumTable(
        "jpeg" to Bitmap.CompressFormat.JPEG,
        "png" to Bitmap.CompressFormat.PNG,
        "webpLossy" to Bitmap.CompressFormat.WEBP_LOSSY,
        "webpLossless" to Bitmap.CompressFormat.WEBP_LOSSLESS,
    )
}

internal fun requireFiniteInt(value: Any?, name: String): Int {
    val number = (value as? Number)?.toDouble()
        ?: throw NacreTypeError("$name must be a finite number")
    if (!number.isFinite()) throw NacreTypeError("$name must be a finite number")
    return number.toInt()
}

internal fun requireFiniteFloat(value: Any?, name: String): Float {
    val number = (value as? Number)?.toDouble()
        ?: throw NacreTypeError("$name must be a finite number")
    if (!number.isFinite()) throw NacreTypeError("$name must be a finite number")
    return number.toFloat()
}

/**
 * Validates and truncates JPEG/WebP compression quality under Android's native 0..100 integer range.
 * Defaults to 92 when omitted (`null`). Throws NacreRangeError outside 0..100.
 */
internal fun normalizeBitmapQuality(value: Any?, name: String = "quality"): Int {
    if (value == null) return 92
    val raw = (value as? Number)?.toDouble()
        ?: throw NacreTypeError("$name must be a finite number")
    if (!raw.isFinite()) throw NacreTypeError("$name must be a finite number")
    val q = raw.toInt()
    if (q < 0 || q > 100) {
        throw NacreRangeError("$name must be between 0 and 100, got $raw")
    }
    return q
}

internal object DrawingHelper {
    @JvmStatic
    fun compressBitmap(bitmap: Bitmap, format: Bitmap.CompressFormat, quality: Int): NacreBlob {
        if (quality < 0 || quality > 100) {
            throw NacreRangeError("quality must be between 0 and 100, got $quality")
        }
        val out = ByteArrayOutputStream()
        if (!bitmap.compress(format, quality, out)) {
            throw NacreTypeError("compress: failed to encode bitmap")
        }
        val mime = when (format) {
            Bitmap.CompressFormat.PNG -> "image/png"
            Bitmap.CompressFormat.JPEG -> "image/jpeg"
            Bitmap.CompressFormat.WEBP_LOSSY,
            Bitmap.CompressFormat.WEBP_LOSSLESS -> "image/webp"
            else -> "application/octet-stream"
        }
        return NacreBlob(out.toByteArray(), mime)
    }

    @JvmStatic
    fun decodeBlob(blob: NacreBlob): Bitmap? =
        BitmapFactory.decodeByteArray(blob.data, 0, blob.data.size)
}
