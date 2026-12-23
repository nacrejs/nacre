// A table mapping integer constants (and Java enum values) <-> strings. The rule:
// drop the prefix, lowercase the first letter; the mapping between names and values lives only on
// the native side.
//
// Errors depend on the position: for a property it throws NacreWarning (JS logs a warning and the
// value stays the same); for method arguments and constructors it throws NacreTypeError. Both list
// all valid values, worded the same as iOS's EnumError.
package nacre.runtime

import android.graphics.PorterDuff
import android.graphics.Shader
import android.os.Build
import java.util.Locale

internal class EnumTable<T>(vararg entries: Pair<String, T>) {
    // Written in ascending order of value (the order in error messages is this order)
    private val entries = entries.toList()

    val choices: String get() = entries.joinToString(" / ") { it.first }

    // All names, in ascending order of value. Handed to JS at startup
    val names: List<String> get() = entries.map { it.first }

    // Reading: native value -> name. null if not in the table
    fun name(value: T): String? = entries.firstOrNull { it.second == value }?.first

    // For a property: unknown names log a warning and the value stays the same. The value itself
    // can be null (outlineProvider's 'none'), so entries are looked up by name, not judged by
    // whether the value is null
    fun forProperty(what: String, given: Any?): T =
        (entries.firstOrNull { it.first == given } ?: throw NacreWarning(message(what, given))).second

    // Method arguments, constructor arguments: unknown names throw TypeError
    fun forArgument(what: String, given: Any?): T =
        (entries.firstOrNull { it.first == given } ?: throw NacreTypeError(message(what, given))).second

    fun message(what: String, given: Any?): String {
        val shown = when (given) {
            is String -> "\"$given\""
            null -> "undefined"
            else -> given.toString()
        }
        return "$what has no value $shown; expected one of: $choices"
    }

    companion object {
        // ARGB_8888 -> argb8888, RGBA_F16 -> rgbaF16, SRC_ATOP -> srcAtop: first segment lowercase,
        // every following segment capitalized under Locale.ROOT
        fun camel(name: String): String = name.lowercase(Locale.ROOT).split('_').mapIndexed { i, part ->
            if (i == 0) part else part.replaceFirstChar { it.uppercaseChar() }
        }.joinToString("")
    }
}

internal object DrawingEnums {
    val tileModes: EnumTable<Shader.TileMode> =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            EnumTable(
                "clamp" to Shader.TileMode.CLAMP,
                "repeat" to Shader.TileMode.REPEAT,
                "mirror" to Shader.TileMode.MIRROR,
                "decal" to Shader.TileMode.DECAL,
            )
        } else {
            EnumTable(
                "clamp" to Shader.TileMode.CLAMP,
                "repeat" to Shader.TileMode.REPEAT,
                "mirror" to Shader.TileMode.MIRROR,
            )
        }

    val porterDuffModes: EnumTable<PorterDuff.Mode> =
        EnumTable(*PorterDuff.Mode.values().map { EnumTable.camel(it.name) to it }.toTypedArray())
}

internal fun requireFiniteInt(v: Any?, what: String): Int {
    val d = v as? Double ?: throw NacreTypeError("$what must be a finite number")
    if (!d.isFinite()) throw NacreTypeError("$what must be a finite number")
    return d.toInt()
}

internal fun requireFiniteFloat(v: Any?, what: String): Float {
    val d = v as? Double ?: throw NacreTypeError("$what must be a finite number")
    if (!d.isFinite()) throw NacreTypeError("$what must be a finite number")
    return d.toFloat()
}
