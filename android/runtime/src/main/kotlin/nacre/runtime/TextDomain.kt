// The text group: on TextView, font size, color, typeface, alignment, line count, ellipsis, line
// height, letter spacing, selectability, font features and variable font axes, baseline-based
// height, auto-sizing, underline and strikethrough, text shadow, measuring; textAlignment on View;
// and Typeface. The JS side is in builtin/parts/32-text.js.
//
// The TextView and View classes are also registered by ViewDomain; they are registered again here
// (same JS class names) so that NativeBridge also asks this domain about their members.
//
// Following the general rules for binding classes: state is kept in JS, and when the view is
// attached JS sets it here in registration order. JS has already checked types, ranges, enum names
// and colors on the spot; this side only validates. Lengths are dp; those that follow fontScaling
// (font size, line height, first and last baseline, auto-sizing) are converted with Java's own
// units: fontScaling true is sp (including the non-linear scaling from Android 14), false is dp.
// Names starting with @ are internal to 32-text.js, not API.
package nacre.runtime

import android.graphics.Paint
import android.graphics.Typeface
import android.os.Build
import android.text.TextUtils
import android.util.TypedValue
import android.view.View
import android.widget.TextView
import kotlin.math.max
import kotlin.math.roundToInt

internal class TextDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        View::class.java to "View",
        TextView::class.java to "TextView",
        Typeface::class.java to "Typeface",
    )

    // ---- Enums ----

    // TextUtils.TruncateAt (a Java enum, not integer constants; the same rule applies); null means
    // no ellipsis
    private val ellipsizes = EnumTable(
        "start" to TextUtils.TruncateAt.START,
        "middle" to TextUtils.TruncateAt.MIDDLE,
        "end" to TextUtils.TruncateAt.END,
        "marquee" to TextUtils.TruncateAt.MARQUEE,
    )

    // View.TEXT_ALIGNMENT_*
    private val alignments = EnumTable(
        "inherit" to View.TEXT_ALIGNMENT_INHERIT,
        "gravity" to View.TEXT_ALIGNMENT_GRAVITY,
        "textStart" to View.TEXT_ALIGNMENT_TEXT_START,
        "textEnd" to View.TEXT_ALIGNMENT_TEXT_END,
        "center" to View.TEXT_ALIGNMENT_CENTER,
        "viewStart" to View.TEXT_ALIGNMENT_VIEW_START,
        "viewEnd" to View.TEXT_ALIGNMENT_VIEW_END,
    )

    // The three Gravity tables are in Gravity.kt and handed to JS by LayoutDomain (table names are
    // globally unique and only one domain can register them); they are not registered again here
    override val enums: Map<String, EnumTable<*>> = mapOf("ellipsize" to ellipsizes, "textAlignment" to alignments)

    // ---- Reading arguments (JS has already converted them; this side only validates) ----

    private fun number(value: Any?, where: String): Double {
        val n = value as? Double
        if (n == null || !n.isFinite()) throw NacreTypeError("$where: expected a finite number")
        return n
    }

    private fun numberOrNull(value: Any?, where: String): Double? = if (value == null) null else number(value, where)

    // Colors: JS has already parsed the CSS notation into an unsigned ARGB number (0-0xFFFFFFFF)
    private fun color(value: Any?, where: String): Int {
        val n = value as? Double
        if (n == null || n < 0 || n > 0xFFFFFFFFL.toDouble() || n != Math.floor(n)) {
            throw NacreTypeError("$where: expected an ARGB color number")
        }
        return n.toLong().toInt()
    }

    private fun bool(value: Any?, where: String): Boolean =
        value as? Boolean ?: throw NacreTypeError("$where: expected a boolean")

    private fun stringOrNull(value: Any?, where: String): String? {
        if (value != null && value !is String) throw NacreTypeError("$where: expected a string or null")
        return value as String?
    }

    // A Float is given to JSON in its own shortest form: 0.1f reads back as 0.1, not
    // 0.10000000149011612
    private fun json(f: Float) = if (f.isFinite()) f.toString() else "null"

    // Lengths that follow fontScaling: true is sp, false is dp
    private fun unit(scaling: Any?) = if (bool(scaling, "fontScaling")) TypedValue.COMPLEX_UNIT_SP else TypedValue.COMPLEX_UNIT_DIP

    private fun px(tv: TextView, unit: Int, value: Double): Float =
        TypedValue.applyDimension(unit, value.toFloat(), tv.resources.displayMetrics)

    private fun density(tv: TextView) = tv.resources.displayMetrics.density

    private fun setPaintFlag(tv: TextView, flag: Int, on: Boolean) {
        tv.paintFlags = if (on) tv.paintFlags or flag else tv.paintFlags and flag.inv()
    }

    // ---- Properties ----

    override fun read(target: Any, name: String): String? {
        if (target is Typeface) return when (name) {
            "weight" -> target.weight.toString()
            "isItalic" -> target.isItalic.toString()
            else -> null
        }
        // Layout values: only attached views get here. lineCount and baseline are null before
        // layout has happened (no layout)
        if (target is TextView) when (name) {
            "resolvedTextSize" -> return json(target.textSize / density(target))
            "lineCount" -> return if (target.layout == null) "null" else target.lineCount.toString()
            "baseline" -> return if (target.layout == null) "null" else json(target.baseline / density(target))
        }
        return null
    }

    override fun write(target: Any, name: String, value: Any?): Boolean {
        if (target is TextView) when (name) {
            "textColor" -> { target.setTextColor(color(value, name)); return true }
            "highlightColor" -> { target.highlightColor = color(value, name); return true }
            "gravity" -> { target.gravity = Gravities.forProperty(value, name); return true }
            // null means no limit: Java uses Integer.MAX_VALUE
            "maxLines" -> { target.maxLines = numberOrNull(value, name)?.toInt() ?: Int.MAX_VALUE; return true }
            "minLines" -> { target.minLines = number(value, name).toInt(); return true }
            "ellipsize" -> {
                target.ellipsize = if (value == null) null else ellipsizes.forProperty(name, value)
                return true
            }
            "letterSpacing" -> { target.letterSpacing = number(value, name).toFloat(); return true }
            "includeFontPadding" -> { target.includeFontPadding = bool(value, name); return true }
            "isTextSelectable" -> {
                target.setTextIsSelectable(bool(value, name))
                syncTextMovementMethod(target)
                return true
            }
            "fontFeatureSettings" -> { target.fontFeatureSettings = stringOrNull(value, name); return true }
            "isUnderlineText" -> { setPaintFlag(target, Paint.UNDERLINE_TEXT_FLAG, bool(value, name)); return true }
            "isStrikeThruText" -> { setPaintFlag(target, Paint.STRIKE_THRU_TEXT_FLAG, bool(value, name)); return true }
        }
        if (target is View && name == "textAlignment") {
            target.textAlignment = alignments.forProperty(name, value)
            return true
        }
        return false
    }

    // ---- Settings that combine several items into one call (internal to 32-text.js) ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        val tv = target as? TextView ?: return null
        when (name) {
            // Typeface and variable font axes [Typeface or null, axes or null], always set
            // together. Java does not manage the relationship between the two for us: changing the
            // typeface does not carry the axes over; setFontVariationSettings does nothing when the
            // axes are written the same as last time; clearing the axes derives from the current
            // typeface (which already has axes), keeping the previous ones. So each time, clear
            // first, switch back to JS's typeface, then set the axes. When no font recognizes these
            // axes Java returns false and sets nothing, which, per JS's state, means not set
            "@font" -> {
                val settings = stringOrNull(args.getOrNull(1), "fontVariationSettings")
                tv.setFontVariationSettings(null)
                tv.typeface = objects.getOrNull(0) as? Typeface
                if (settings != null) tv.setFontVariationSettings(settings)
            }
            // Font size [size, fontScaling]. Java ignores it while auto-sizing is on; JS sets it
            // again when auto-sizing is turned off
            "@textSize" -> tv.setTextSize(unit(args.getOrNull(1)), number(args.getOrNull(0), "textSize").toFloat())
            // Line height [dp or null, fontScaling]. null is the font's own line height
            "@lineHeight" -> {
                val value = numberOrNull(args.getOrNull(0), "lineHeight")
                val unit = unit(args.getOrNull(1))
                when {
                    value == null -> tv.setLineSpacing(0f, 1f)
                    Build.VERSION.SDK_INT >= 34 -> tv.setLineHeight(unit, value.toFloat())
                    // Before Android 14 there is no version with a unit: convert to pixels and set
                    // (JS resets it when the system font size changes)
                    else -> tv.lineHeight = px(tv, unit, value).roundToInt()
                }
            }
            // First and last baselines [first, last, fontScaling, top padding, bottom padding] (the
            // paddings are JS's values converted to pixels). A side that is set is converted into
            // padding from the font metrics, overriding JS's padding; a null side uses JS's
            // padding. Computed like Java's setFirstBaselineToTopHeight, except that when the
            // requested distance is smaller than the font's own, the padding is 0 (Java leaves it
            // unchanged)
            "@baselines" -> {
                val first = numberOrNull(args.getOrNull(0), "firstBaselineToTopHeight")
                val last = numberOrNull(args.getOrNull(1), "lastBaselineToBottomHeight")
                val unit = unit(args.getOrNull(2))
                var top = number(args.getOrNull(3), "paddingTop").toInt()
                var bottom = number(args.getOrNull(4), "paddingBottom").toInt()
                val metrics = tv.paint.fontMetricsInt
                if (first != null) {
                    val fontTop = if (tv.includeFontPadding) metrics.top else metrics.ascent
                    top = max(0, px(tv, unit, first).roundToInt() + fontTop)
                }
                if (last != null) {
                    val fontBottom = if (tv.includeFontPadding) metrics.bottom else metrics.descent
                    bottom = max(0, px(tv, unit, last).roundToInt() - fontBottom)
                }
                tv.setPaddingRelative(tv.paddingStart, top, tv.paddingEnd, bottom)
            }
            // Text shadow [null] or [radius, dx, dy (pixels), color]
            "@textShadow" -> {
                if (args.getOrNull(0) == null) {
                    tv.setShadowLayer(0f, 0f, 0f, 0)
                } else {
                    if (args.size < 4) throw NacreTypeError("textShadow: expected 4 values")
                    tv.setShadowLayer(number(args[0], "radius").toFloat(), number(args[1], "dx").toFloat(),
                                      number(args[2], "dy").toFloat(), color(args[3], "color"))
                }
            }
            // Auto-sizing [null], ['range', min, max, step, fontScaling] or ['sizes', [..],
            // fontScaling]. Java takes integers in some unit, and dp can be fractional, so convert
            // to pixels by unit first and then round
            "@autoSize" -> when (args.getOrNull(0)) {
                null -> tv.setAutoSizeTextTypeWithDefaults(TextView.AUTO_SIZE_TEXT_TYPE_NONE)
                "range" -> {
                    val unit = unit(args.getOrNull(4))
                    val min = max(1, px(tv, unit, number(args.getOrNull(1), "min")).roundToInt())
                    val maxSize = px(tv, unit, number(args.getOrNull(2), "max")).roundToInt()
                    val step = max(1, px(tv, unit, number(args.getOrNull(3), "step")).roundToInt())
                    tv.setAutoSizeTextTypeUniformWithConfiguration(min, maxSize, step, TypedValue.COMPLEX_UNIT_PX)
                }
                "sizes" -> {
                    val unit = unit(args.getOrNull(2))
                    val sizes = args.getOrNull(1) as? List<*> ?: throw NacreTypeError("autoSize.sizes: expected an array")
                    tv.setAutoSizeTextTypeUniformWithPresetSizes(
                        sizes.map { max(1, px(tv, unit, number(it, "sizes")).roundToInt()) }.toIntArray(),
                        TypedValue.COMPLEX_UNIT_PX)
                }
                else -> throw NacreTypeError("autoSize: unknown kind")
            }
            else -> return null
        }
        return "null"
    }

    // ---- Class-level members of Typeface ----

    override fun classObject(className: String, name: String): Any? {
        if (className != "Typeface") return NOT_MINE
        return when (name) {
            "DEFAULT" -> Typeface.DEFAULT
            "SANS_SERIF" -> Typeface.SANS_SERIF
            "SERIF" -> Typeface.SERIF
            "MONOSPACE" -> Typeface.MONOSPACE
            else -> NOT_MINE
        }
    }

    override fun classCallObject(className: String, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (className != "Typeface") return NOT_MINE
        return when (name) {
            // create(family, { weight, italic }): family is a Typeface, a font family name, or null
            // (the default font family). An option not given follows family's own; with neither
            // given it is family itself
            "create" -> {
                val base = objects.getOrNull(0) as? Typeface
                    ?: Typeface.create(stringOrNull(args.getOrNull(0), "family"), Typeface.NORMAL)
                val weight = numberOrNull(args.getOrNull(1), "weight")?.toInt()
                val italic = args.getOrNull(2)?.let { bool(it, "italic") }
                if (weight == null && italic == null) base
                else Typeface.create(base, weight ?: base.weight, italic ?: base.isItalic)
            }
            "createFromAsset" -> {
                val path = args.getOrNull(0) as? String ?: throw NacreTypeError("createFromAsset: path must be a string")
                Typeface.createFromAsset(host.app.assets, "$PROJECT_ASSETS/$path")
            }
            else -> NOT_MINE
        }
    }

    companion object {
        // Location of the project's assets/ in the package (the CLI copies them here, see
        // js.assetsTo in packages/android/nacre-android.json)
        const val PROJECT_ASSETS = "app"
    }
}
