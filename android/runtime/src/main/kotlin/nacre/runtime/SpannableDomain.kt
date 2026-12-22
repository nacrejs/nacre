// Rich text spans: builds native android.text.SpannableStringBuilder instances from JS span specs
// on TextView and forwards ClickableSpan taps back to the owning TextView via @spanclick.
// JS side is in builtin/parts/67-spannable.js.
package nacre.runtime

import android.graphics.Typeface
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.TextPaint
import android.text.method.ArrowKeyMovementMethod
import android.text.method.LinkMovementMethod
import android.text.style.AbsoluteSizeSpan
import android.text.style.BackgroundColorSpan
import android.text.style.ClickableSpan
import android.text.style.ForegroundColorSpan
import android.text.style.RelativeSizeSpan
import android.text.style.StrikethroughSpan
import android.text.style.StyleSpan
import android.text.style.TypefaceSpan
import android.text.style.UnderlineSpan
import android.view.View
import android.widget.EditText
import android.widget.TextView

// Reconcile movementMethod between clickable spans and text selectability (shared with TextDomain).
internal fun syncTextMovementMethod(tv: TextView) {
    val spanned = tv.text as? Spanned
    val hasClickable = spanned != null &&
        spanned.getSpans(0, spanned.length, ClickableSpan::class.java).isNotEmpty()
    if (hasClickable) {
        if (tv.movementMethod !is LinkMovementMethod) {
            tv.movementMethod = LinkMovementMethod.getInstance()
        }
    } else if (tv.isTextSelectable) {
        if (tv.movementMethod !is ArrowKeyMovementMethod) {
            tv.movementMethod = ArrowKeyMovementMethod.getInstance()
        }
    } else if (tv.movementMethod is LinkMovementMethod) {
        tv.movementMethod = if (tv is EditText) ArrowKeyMovementMethod.getInstance() else null
    }
}

internal class SpannableDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        TextView::class.java to "TextView",
    )

    private val spanStyles = EnumTable(
        "normal" to Typeface.NORMAL,
        "bold" to Typeface.BOLD,
        "italic" to Typeface.ITALIC,
        "boldItalic" to Typeface.BOLD_ITALIC,
    )

    private val spanFlags = EnumTable(
        "exclusiveExclusive" to Spanned.SPAN_EXCLUSIVE_EXCLUSIVE,
        "exclusiveInclusive" to Spanned.SPAN_EXCLUSIVE_INCLUSIVE,
        "inclusiveExclusive" to Spanned.SPAN_INCLUSIVE_EXCLUSIVE,
        "inclusiveInclusive" to Spanned.SPAN_INCLUSIVE_INCLUSIVE,
    )

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "spanStyle" to spanStyles,
        "spanFlag" to spanFlags,
    )

    private inner class NacreClickableSpan(
        private val spanId: Int,
        private val color: Int?,
        private val underline: Boolean,
    ) : ClickableSpan() {
        override fun onClick(widget: View) {
            host.emitter.json(widget, "@spanclick", "{\"detail\":{\"id\":$spanId}}", "CustomEvent")
        }

        override fun updateDrawState(ds: TextPaint) {
            ds.color = color ?: ds.linkColor
            ds.isUnderlineText = underline
        }
    }

    private fun int(v: Any?, what: String): Int =
        (v as? Double)?.toInt() ?: throw NacreTypeError("$what must be an integer")

    private fun float(v: Any?, what: String): Float {
        val d = v as? Double ?: throw NacreTypeError("$what must be a finite number")
        if (!d.isFinite()) throw NacreTypeError("$what must be a finite number")
        return d.toFloat()
    }

    private fun bool(v: Any?, what: String): Boolean =
        v as? Boolean ?: throw NacreTypeError("$what must be a boolean")

    private fun color(v: Any?, what: String): Int {
        val d = v as? Double ?: throw NacreTypeError("$what must be a color")
        if (d < 0 || d > 0xFFFFFFFFL.toDouble() || d != Math.floor(d)) throw NacreTypeError("$what must be a color")
        return d.toLong().toInt()
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        val tv = target as? TextView ?: return null
        when (name) {
            "@clearSpanLink" -> syncTextMovementMethod(tv)
            "@setSpannable" -> {
                val text = args.getOrNull(0) as? String ?: throw NacreTypeError("@setSpannable: text must be a string")
                val spans = args.getOrNull(1) as? List<*> ?: throw NacreTypeError("@setSpannable: spans must be an array")
                val ssb = SpannableStringBuilder(text)
                for (item in spans) {
                    val m = item as? Map<*, *> ?: throw NacreTypeError("@setSpannable: invalid span entry")
                    val start = int(m["start"], "start").coerceIn(0, ssb.length)
                    val end = int(m["end"], "end").coerceIn(start, ssb.length)
                    val flags = spanFlags.forArgument("flags", m["flags"])
                    val span: Any = when (m["kind"]) {
                        "foregroundColor" -> ForegroundColorSpan(color(m["color"], "color"))
                        "backgroundColor" -> BackgroundColorSpan(color(m["color"], "color"))
                        "absoluteSize" -> AbsoluteSizeSpan(maxOf(1, int(m["sizePx"], "sizePx")), false)
                        "relativeSize" -> RelativeSizeSpan(float(m["proportion"], "proportion"))
                        "style" -> StyleSpan(spanStyles.forArgument("style", m["style"]))
                        "underline" -> UnderlineSpan()
                        "strikethrough" -> StrikethroughSpan()
                        "typeface" -> {
                            val objIdx = int(m["objIndex"], "objIndex")
                            val tf = objects.getOrNull(objIdx) as? Typeface
                                ?: throw NacreTypeError("TypefaceSpan: invalid Typeface")
                            TypefaceSpan(tf)
                        }
                        "clickable" -> {
                            val id = int(m["id"], "id")
                            val col = m["color"]?.let { color(it, "color") }
                            val underline = bool(m["underline"], "underline")
                            NacreClickableSpan(id, col, underline)
                        }
                        else -> throw NacreTypeError("@setSpannable: unknown span kind")
                    }
                    ssb.setSpan(span, start, end, flags)
                }
                tv.setText(ssb, TextView.BufferType.SPANNABLE)
                syncTextMovementMethod(tv)
            }
            else -> return null
        }
        return "null"
    }
}
