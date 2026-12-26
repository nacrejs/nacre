// A table mapping integer constants (and Java enum values) <-> strings.
package nacre.runtime

import java.util.Locale

internal class EnumTable<T>(vararg entries: Pair<String, T>) {
    private val entries = entries.toList()

    val choices: String get() = entries.joinToString(" / ") { it.first }
    val names: List<String> get() = entries.map { it.first }

    fun name(value: T): String? = entries.firstOrNull { it.second == value }?.first

    fun forProperty(what: String, given: Any?): T =
        (entries.firstOrNull { it.first == given } ?: throw NacreWarning(message(what, given))).second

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
        fun camel(name: String): String = name.lowercase(Locale.ROOT).split('_').mapIndexed { i, part ->
            if (i == 0) part else part.replaceFirstChar { it.uppercaseChar() }
        }.joinToString("")
    }
}
