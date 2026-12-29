// Bridges for Typeface, TextView/EditText extended properties, AutoSize, Locales, and SpannableStringBuilder.
package nacre.runtime

import android.app.Application
import android.content.res.ColorStateList
import android.graphics.Typeface
import android.graphics.text.LineBreakConfig
import android.graphics.text.LineBreaker
import android.os.Build
import android.os.LocaleList
import android.text.InputFilter
import android.text.Layout
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.TextPaint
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
import android.util.TypedValue
import android.view.View
import android.widget.EditText
import android.widget.TextView
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.Locale
import java.util.WeakHashMap
import kotlin.math.floor

internal class NacreClickableSpan(
    val customColor: Int?,
    val isUnderlineText: Boolean,
    private val onSpanClick: (NacreClickableSpan) -> Unit,
) : ClickableSpan() {
    override fun onClick(widget: View) {
        onSpanClick(this)
    }

    override fun updateDrawState(ds: TextPaint) {
        super.updateDrawState(ds)
        customColor?.let { ds.color = it }
        ds.isUnderlineText = isUnderlineText
    }
}

internal object TextExtrasBridge {
    sealed interface AutoSizeSpec {
        data class Uniform(val minPx: Int, val maxPx: Int, val stepPx: Int) : AutoSizeSpec
        data class Preset(val sizesPx: IntArray) : AutoSizeSpec
    }

    fun textAlignmentCode(name: String): Int = when (name) {
        "inherit" -> View.TEXT_ALIGNMENT_INHERIT
        "gravity" -> View.TEXT_ALIGNMENT_GRAVITY
        "textStart" -> View.TEXT_ALIGNMENT_TEXT_START
        "textEnd" -> View.TEXT_ALIGNMENT_TEXT_END
        "center" -> View.TEXT_ALIGNMENT_CENTER
        "viewStart" -> View.TEXT_ALIGNMENT_VIEW_START
        "viewEnd" -> View.TEXT_ALIGNMENT_VIEW_END
        else -> throw NacreTypeError(
            "textAlignment has no value \"$name\"; expected one of: inherit / gravity / textStart / textEnd / center / viewStart / viewEnd",
        )
    }

    fun textAlignmentName(code: Int): String = when (code) {
        View.TEXT_ALIGNMENT_GRAVITY -> "gravity"
        View.TEXT_ALIGNMENT_TEXT_START -> "textStart"
        View.TEXT_ALIGNMENT_TEXT_END -> "textEnd"
        View.TEXT_ALIGNMENT_CENTER -> "center"
        View.TEXT_ALIGNMENT_VIEW_START -> "viewStart"
        View.TEXT_ALIGNMENT_VIEW_END -> "viewEnd"
        else -> "inherit"
    }

    fun breakStrategyCode(name: String): Int = when (name) {
        "simple" -> Layout.BREAK_STRATEGY_SIMPLE
        "highQuality" -> Layout.BREAK_STRATEGY_HIGH_QUALITY
        "balanced" -> Layout.BREAK_STRATEGY_BALANCED
        else -> throw NacreTypeError(
            "breakStrategy has no value \"$name\"; expected one of: simple / highQuality / balanced",
        )
    }

    fun breakStrategyName(code: Int): String = when (code) {
        Layout.BREAK_STRATEGY_HIGH_QUALITY -> "highQuality"
        Layout.BREAK_STRATEGY_BALANCED -> "balanced"
        else -> "simple"
    }

    fun hyphenationFrequencyCode(name: String): Int = when (name) {
        "none" -> Layout.HYPHENATION_FREQUENCY_NONE
        "normal" -> Layout.HYPHENATION_FREQUENCY_NORMAL
        "full" -> Layout.HYPHENATION_FREQUENCY_FULL
        "normalFast" -> if (Build.VERSION.SDK_INT >= 33) Layout.HYPHENATION_FREQUENCY_NORMAL_FAST
        else throw NacreTypeError("hyphenationFrequency 'normalFast' requires Android 13 (API 33)")
        "fullFast" -> if (Build.VERSION.SDK_INT >= 33) Layout.HYPHENATION_FREQUENCY_FULL_FAST
        else throw NacreTypeError("hyphenationFrequency 'fullFast' requires Android 13 (API 33)")
        else -> throw NacreTypeError(
            "hyphenationFrequency has no value \"$name\"; expected one of: none / normal / full / normalFast / fullFast",
        )
    }

    fun hyphenationFrequencyName(code: Int): String = when (code) {
        Layout.HYPHENATION_FREQUENCY_NORMAL -> "normal"
        Layout.HYPHENATION_FREQUENCY_FULL -> "full"
        3 -> "normalFast"
        4 -> "fullFast"
        else -> "none"
    }

    fun justificationModeCode(name: String): Int = when (name) {
        "none" -> LineBreaker.JUSTIFICATION_MODE_NONE
        "interWord" -> LineBreaker.JUSTIFICATION_MODE_INTER_WORD
        "interCharacter" -> if (Build.VERSION.SDK_INT >= 35) LineBreaker.JUSTIFICATION_MODE_INTER_CHARACTER
        else throw NacreTypeError("justificationMode 'interCharacter' requires Android 15 (API 35)")
        else -> throw NacreTypeError(
            "justificationMode has no value \"$name\"; expected one of: none / interWord / interCharacter",
        )
    }

    fun justificationModeName(code: Int): String = when (code) {
        LineBreaker.JUSTIFICATION_MODE_INTER_WORD -> "interWord"
        LineBreaker.JUSTIFICATION_MODE_INTER_CHARACTER -> "interCharacter"
        else -> "none"
    }

    fun lineBreakStyleCode(name: String): Int = when (name) {
        "none" -> LineBreakConfig.LINE_BREAK_STYLE_NONE
        "loose" -> LineBreakConfig.LINE_BREAK_STYLE_LOOSE
        "normal" -> LineBreakConfig.LINE_BREAK_STYLE_NORMAL
        "strict" -> LineBreakConfig.LINE_BREAK_STYLE_STRICT
        "noBreak" -> if (Build.VERSION.SDK_INT >= 35) LineBreakConfig.LINE_BREAK_STYLE_NO_BREAK
        else throw NacreTypeError("lineBreakStyle 'noBreak' requires Android 15 (API 35)")
        "auto" -> if (Build.VERSION.SDK_INT >= 35) LineBreakConfig.LINE_BREAK_STYLE_AUTO
        else throw NacreTypeError("lineBreakStyle 'auto' requires Android 15 (API 35)")
        else -> throw NacreTypeError(
            "lineBreakStyle has no value \"$name\"; expected one of: none / loose / normal / strict / noBreak / auto",
        )
    }

    fun lineBreakStyleName(code: Int): String = when (code) {
        LineBreakConfig.LINE_BREAK_STYLE_LOOSE -> "loose"
        LineBreakConfig.LINE_BREAK_STYLE_NORMAL -> "normal"
        LineBreakConfig.LINE_BREAK_STYLE_STRICT -> "strict"
        4 -> "noBreak"
        5 -> "auto"
        else -> "none"
    }

    fun lineBreakWordStyleCode(name: String): Int = when (name) {
        "none" -> LineBreakConfig.LINE_BREAK_WORD_STYLE_NONE
        "phrase" -> LineBreakConfig.LINE_BREAK_WORD_STYLE_PHRASE
        "auto" -> if (Build.VERSION.SDK_INT >= 35) LineBreakConfig.LINE_BREAK_WORD_STYLE_AUTO
        else throw NacreTypeError("lineBreakWordStyle 'auto' requires Android 15 (API 35)")
        else -> throw NacreTypeError(
            "lineBreakWordStyle has no value \"$name\"; expected one of: none / phrase / auto",
        )
    }

    fun lineBreakWordStyleName(code: Int): String = when (code) {
        LineBreakConfig.LINE_BREAK_WORD_STYLE_PHRASE -> "phrase"
        2 -> "auto"
        else -> "none"
    }

    fun spanFlagCode(name: String): Int = when (name) {
        "exclusiveExclusive" -> Spanned.SPAN_EXCLUSIVE_EXCLUSIVE
        "exclusiveInclusive" -> Spanned.SPAN_EXCLUSIVE_INCLUSIVE
        "inclusiveExclusive" -> Spanned.SPAN_INCLUSIVE_EXCLUSIVE
        "inclusiveInclusive" -> Spanned.SPAN_INCLUSIVE_INCLUSIVE
        else -> throw NacreTypeError(
            "SpanFlag has no value \"$name\"; expected one of: exclusiveExclusive / exclusiveInclusive / inclusiveExclusive / inclusiveInclusive",
        )
    }

    fun spanFlagName(code: Int): String = when (code and Spanned.SPAN_POINT_MARK_MASK) {
        Spanned.SPAN_EXCLUSIVE_INCLUSIVE -> "exclusiveInclusive"
        Spanned.SPAN_INCLUSIVE_EXCLUSIVE -> "inclusiveExclusive"
        Spanned.SPAN_INCLUSIVE_INCLUSIVE -> "inclusiveInclusive"
        else -> "exclusiveExclusive"
    }

    fun styleSpanCode(name: String): Int = when (name) {
        "normal" -> Typeface.NORMAL
        "bold" -> Typeface.BOLD
        "italic" -> Typeface.ITALIC
        "boldItalic" -> Typeface.BOLD_ITALIC
        else -> throw NacreTypeError(
            "SpanStyle has no value \"$name\"; expected one of: normal / bold / italic / boldItalic",
        )
    }

    fun styleSpanName(code: Int): String = when (code) {
        Typeface.BOLD -> "bold"
        Typeface.ITALIC -> "italic"
        Typeface.BOLD_ITALIC -> "boldItalic"
        else -> "normal"
    }

    private fun intField(obj: JSONObject, key: String, what: String): Int {
        if (!obj.has(key) || obj.isNull(key)) throw NacreTypeError("$what.$key must be a number")
        val v = obj.opt(key) as? Number ?: throw NacreTypeError("$what.$key must be a number")
        val d = v.toDouble()
        if (!d.isFinite() || floor(d) != d) throw NacreRangeError("$what.$key must be an integer")
        return d.toInt()
    }

    fun parseAutoSizeJson(json: String): AutoSizeSpec? {
        val trimmed = json.trim()
        if (trimmed.isEmpty() || trimmed == "null") return null
        val obj = try {
            JSONObject(trimmed)
        } catch (t: Throwable) {
            throw NacreTypeError("autoSize: invalid config: ${t.message}")
        }
        if (obj.has("sizes") && !obj.isNull("sizes")) {
            val arr = obj.optJSONArray("sizes") ?: throw NacreTypeError("autoSize.sizes must be an array")
            if (arr.length() == 0) throw NacreRangeError("autoSize.sizes must not be empty")
            val out = IntArray(arr.length())
            for (i in 0 until arr.length()) {
                val n = arr.opt(i) as? Number ?: throw NacreTypeError("autoSize.sizes[$i] must be a number")
                val d = n.toDouble()
                if (!d.isFinite() || floor(d) != d || d <= 0.0) {
                    throw NacreRangeError("autoSize.sizes[$i] must be a positive integer")
                }
                out[i] = d.toInt()
            }
            return AutoSizeSpec.Preset(out)
        }
        val min = intField(obj, "min", "autoSize")
        val max = intField(obj, "max", "autoSize")
        val step = intField(obj, "step", "autoSize")
        if (min <= 0) throw NacreRangeError("autoSize.min must be positive")
        if (max <= min) throw NacreRangeError("autoSize.max ($max) must be greater than min ($min)")
        if (step <= 0) throw NacreRangeError("autoSize.step must be positive")
        return AutoSizeSpec.Uniform(min, max, step)
    }

    fun applyAutoSize(tv: TextView, spec: AutoSizeSpec?) {
        when (spec) {
            null -> tv.setAutoSizeTextTypeWithDefaults(TextView.AUTO_SIZE_TEXT_TYPE_NONE)
            is AutoSizeSpec.Uniform -> tv.setAutoSizeTextTypeUniformWithConfiguration(
                spec.minPx, spec.maxPx, spec.stepPx, TypedValue.COMPLEX_UNIT_PX,
            )
            is AutoSizeSpec.Preset -> tv.setAutoSizeTextTypeUniformWithPresetSizes(
                spec.sizesPx, TypedValue.COMPLEX_UNIT_PX,
            )
        }
    }

    fun readAutoSizeJson(tv: TextView): String {
        if (tv.autoSizeTextType == TextView.AUTO_SIZE_TEXT_TYPE_NONE) return "null"
        val presets = tv.autoSizeTextAvailableSizes
        val min = tv.autoSizeMinTextSize
        val max = tv.autoSizeMaxTextSize
        val step = tv.autoSizeStepGranularity
        if (min > 0 && max > min && step > 0) {
            return JSONObject().put("min", min).put("max", max).put("step", step).toString()
        }
        val arr = JSONArray()
        for (s in presets) arr.put(s)
        return JSONObject().put("sizes", arr).toString()
    }

    fun clampSelection(start: Int, end: Int, textLength: Int): Pair<Int, Int> {
        if (start < 0 || end < 0) {
            throw NacreRangeError("selection indices must be non-negative")
        }
        if (start > end) {
            throw NacreRangeError("selection start ($start) cannot exceed end ($end)")
        }
        return start.coerceAtMost(textLength) to end.coerceAtMost(textLength)
    }

    fun validateSpanRange(start: Int, end: Int, length: Int, what: String) {
        if (start < 0 || start > end || end > length) {
            throw NacreRangeError("$what: range [$start, $end) is out of bounds for length $length")
        }
    }

    fun parseLocaleListJson(json: String, what: String): LocaleList? {
        val trimmed = json.trim()
        if (trimmed.isEmpty() || trimmed == "null") return null
        val arr = try {
            JSONArray(trimmed)
        } catch (t: Throwable) {
            throw NacreTypeError("$what: expected an array of BCP 47 language tags")
        }
        if (arr.length() == 0) {
            throw NacreRangeError("$what: locale tag list must not be empty")
        }
        val locales = ArrayList<Locale>(arr.length())
        for (i in 0 until arr.length()) {
            val raw = arr.opt(i) as? String
                ?: throw NacreTypeError("$what[$i]: expected a string language tag")
            if (raw.isBlank()) throw NacreTypeError("$what[$i]: language tag must not be blank")
            val parsed = Locale.forLanguageTag(raw)
            if (parsed.language.isEmpty()) {
                throw NacreTypeError("$what[$i]: invalid BCP 47 language tag \"$raw\"")
            }
            locales.add(parsed)
        }
        return LocaleList(*locales.toTypedArray())
    }

    fun localeListToJson(list: LocaleList?): String {
        if (list == null || list.isEmpty) return "null"
        val arr = JSONArray()
        for (i in 0 until list.size()) {
            arr.put(list.get(i).toLanguageTag())
        }
        return arr.toString()
        // SDK check helper for Android 13 / 15 gated enum variants
        // Retained helpers live below alongside span validation so both JVM tests and Android callers
        // share the same atomic validation boundary.
    }

    fun isKnownSpan(o: Any): Boolean =
        o is ForegroundColorSpan ||
            o is BackgroundColorSpan ||
            o is AbsoluteSizeSpan ||
            o is RelativeSizeSpan ||
            o is StyleSpan ||
            o is UnderlineSpan ||
            o is StrikethroughSpan ||
            o is TypefaceSpan ||
            o is ClickableSpan

    fun requireSpan(span: Any, method: String, isSpan: (Any) -> Boolean = ::isKnownSpan): Any {
        if (!isSpan(span)) throw NacreTypeError("$method: invalid TextSpan")
        return span
    }

    fun appendAtomic(
        currentLength: () -> Int,
        appendText: () -> Unit,
        applySpan: (span: Any, start: Int, end: Int, flags: Int) -> Unit,
        spans: Array<Any>,
        flagName: String,
        isSpan: (Any) -> Boolean = ::isKnownSpan,
    ) {
        // Validate every argument before mutating the buffer so failures leave it unchanged.
        val code = spanFlagCode(flagName)
        for (sp in spans) requireSpan(sp, "append", isSpan)
        val start = currentLength()
        appendText()
        val end = currentLength()
        for (sp in spans) applySpan(sp, start, end, code)
    }
}

internal class TextAndSpannableServices(
    private val app: Application,
    private val emitter: NativeBridge.Emitter,
) {
    private val selectAllOnFocusState = WeakHashMap<TextView, Boolean>()

    fun getSelectAllOnFocus(tv: TextView): Boolean = selectAllOnFocusState[tv] ?: false

    fun setSelectAllOnFocus(tv: TextView, enabled: Boolean) {
        selectAllOnFocusState[tv] = enabled
        tv.setSelectAllOnFocus(enabled)
    }
    fun createTypeface(familyArg: String?, familyObj: Typeface?, weight: Int, italic: Boolean, hasWeight: Boolean, hasItalic: Boolean): Typeface {
        val base = when {
            familyObj != null -> familyObj
            familyArg != null -> Typeface.create(familyArg, Typeface.NORMAL)
            else -> Typeface.DEFAULT
        }
        if (hasWeight) {
            if (weight < 1 || weight > 1000) {
                throw NacreRangeError("Typeface.create: weight must be between 1 and 1000, got $weight")
            }
            val targetItalic = if (hasItalic) italic else base.isItalic
            return Typeface.create(base, weight, targetItalic)
        }
        if (hasItalic) {
            val style = when {
                base.weight >= 600 && italic -> Typeface.BOLD_ITALIC
                base.weight >= 600 -> Typeface.BOLD
                italic -> Typeface.ITALIC
                else -> Typeface.NORMAL
            }
            return Typeface.create(base, style)
        }
        return base
    }

    fun typefaceFromAsset(path: String): Typeface {
        if (path.isEmpty()) throw NacreTypeError("Typeface.createFromAsset: path must not be empty")
        val assetPrefix = FileSystemHelpers.ASSETS + "/"
        val rel = when {
            path.startsWith(assetPrefix) -> path.substring(assetPrefix.length).trimStart('/')
            else -> path.trimStart('/')
        }
        return Typeface.createFromAsset(app.assets, "${FileSystemHelpers.ASSET_ROOT}/$rel")
    }

    fun typefaceFromFile(path: String): Typeface {
        if (!path.startsWith("/")) {
            throw NacreTypeError("Typeface.createFromFile: path must be absolute, got \"$path\"")
        }
        return Typeface.createFromFile(File(path))
    }

    fun createClickableSpan(color: Int?, isUnderlineText: Boolean): NacreClickableSpan =
        NacreClickableSpan(color, isUnderlineText) { span ->
            emitter.plain(span, "click")
        }

    fun readMaxLength(et: EditText): Int {
        for (f in et.filters) {
            if (f is InputFilter.LengthFilter) return f.max
        }
        return -1
    }

    fun writeMaxLength(et: EditText, limit: Int?) {
        val kept = et.filters.filter { it !is InputFilter.LengthFilter }.toMutableList()
        if (limit != null) {
            if (limit < 0) throw NacreRangeError("maxLength must be non-negative")
            kept.add(InputFilter.LengthFilter(limit))
        }
        et.filters = kept.toTypedArray()
    }

    fun setSpannableText(tv: TextView, ssb: SpannableStringBuilder) {
        val hasClickable = ssb.getSpans(0, ssb.length, ClickableSpan::class.java).isNotEmpty()
        tv.text = ssb
        if (hasClickable && tv.movementMethod == null) {
            tv.movementMethod = LinkMovementMethod.getInstance()
        }
    }

    fun setSelection(et: EditText, start: Int, end: Int) {
        val (s, e) = TextExtrasBridge.clampSelection(start, end, et.text?.length ?: 0)
        et.setSelection(s, e)
    }

    fun getSelectionJson(et: EditText): String =
        JSONObject().put("start", et.selectionStart.coerceAtLeast(0)).put("end", et.selectionEnd.coerceAtLeast(0)).toString()

    fun setTextLocales(tv: TextView, json: String) {
        val list = TextExtrasBridge.parseLocaleListJson(json, "textLocales")
        if (list == null) {
            tv.textLocale = Locale.getDefault()
        } else {
            tv.textLocales = list
        }
    }

    fun getTextLocalesJson(tv: TextView): String = TextExtrasBridge.localeListToJson(tv.textLocales)

    fun setImeHintLocales(et: EditText, json: String) {
        et.imeHintLocales = TextExtrasBridge.parseLocaleListJson(json, "imeHintLocales")
    }

    fun getImeHintLocalesJson(et: EditText): String = TextExtrasBridge.localeListToJson(et.imeHintLocales)

    fun setAutoSize(tv: TextView, json: String) {
        TextExtrasBridge.applyAutoSize(tv, TextExtrasBridge.parseAutoSizeJson(json))
    }

    fun getAutoSize(tv: TextView): String = TextExtrasBridge.readAutoSizeJson(tv)

    fun setLinkTextColor(tv: TextView, color: Int) {
        tv.setLinkTextColor(ColorStateList.valueOf(color))
    }

    fun getTextViewEnum(tv: TextView, prop: String): String = when (prop) {
        "breakStrategy" -> TextExtrasBridge.breakStrategyName(tv.breakStrategy)
        "hyphenationFrequency" -> TextExtrasBridge.hyphenationFrequencyName(tv.hyphenationFrequency)
        "justificationMode" -> TextExtrasBridge.justificationModeName(tv.justificationMode)
        "lineBreakStyle" -> if (Build.VERSION.SDK_INT >= 33) {
            TextExtrasBridge.lineBreakStyleName(tv.lineBreakStyle)
        } else "none"
        "lineBreakWordStyle" -> if (Build.VERSION.SDK_INT >= 33) {
            TextExtrasBridge.lineBreakWordStyleName(tv.lineBreakWordStyle)
        } else "none"
        else -> throw NacreTypeError("TextView has no enum property $prop")
    }

    fun setTextViewEnum(tv: TextView, prop: String, name: String) {
        when (prop) {
            "breakStrategy" -> tv.breakStrategy = TextExtrasBridge.breakStrategyCode(name)
            "hyphenationFrequency" -> tv.hyphenationFrequency = TextExtrasBridge.hyphenationFrequencyCode(name)
            "justificationMode" -> tv.justificationMode = TextExtrasBridge.justificationModeCode(name)
            "lineBreakStyle" -> {
                if (Build.VERSION.SDK_INT < 33) {
                    throw NacreTypeError("lineBreakStyle requires Android 13 (API 33)")
                }
                tv.lineBreakStyle = TextExtrasBridge.lineBreakStyleCode(name)
            }
            "lineBreakWordStyle" -> {
                if (Build.VERSION.SDK_INT < 33) {
                    throw NacreTypeError("lineBreakWordStyle requires Android 13 (API 33)")
                }
                tv.lineBreakWordStyle = TextExtrasBridge.lineBreakWordStyleCode(name)
            }
            else -> throw NacreTypeError("TextView has no enum property $prop")
        }
    }

    fun spannableAppend(ssb: SpannableStringBuilder, text: String, spans: Array<Any>, flagName: String) {
        TextExtrasBridge.appendAtomic(
            currentLength = { ssb.length },
            appendText = { ssb.append(text) },
            applySpan = { sp, start, end, code -> ssb.setSpan(sp, start, end, code) },
            spans = spans,
            flagName = flagName,
        )
    }

    fun spannableInsert(ssb: SpannableStringBuilder, where: Int, text: String) {
        if (where < 0 || where > ssb.length) {
            throw NacreRangeError("insert: index $where out of bounds for length ${ssb.length}")
        }
        ssb.insert(where, text)
    }

    fun spannableDelete(ssb: SpannableStringBuilder, start: Int, end: Int) {
        TextExtrasBridge.validateSpanRange(start, end, ssb.length, "delete")
        ssb.delete(start, end)
    }

    fun spannableReplace(ssb: SpannableStringBuilder, start: Int, end: Int, text: String) {
        TextExtrasBridge.validateSpanRange(start, end, ssb.length, "replace")
        ssb.replace(start, end, text)
    }

    fun spannableSetSpan(ssb: SpannableStringBuilder, span: Any, start: Int, end: Int, flagName: String) {
        TextExtrasBridge.requireSpan(span, "setSpan")
        TextExtrasBridge.validateSpanRange(start, end, ssb.length, "setSpan")
        ssb.setSpan(span, start, end, TextExtrasBridge.spanFlagCode(flagName))
    }

    fun spannableRemoveSpan(ssb: SpannableStringBuilder, span: Any) {
        TextExtrasBridge.requireSpan(span, "removeSpan")
        ssb.removeSpan(span)
    }

    fun spannableSpanBoundary(ssb: SpannableStringBuilder, span: Any, end: Boolean): Int {
        TextExtrasBridge.requireSpan(span, if (end) "getSpanEnd" else "getSpanStart")
        return if (end) ssb.getSpanEnd(span) else ssb.getSpanStart(span)
    }

    fun spannableGetSpans(ssb: SpannableStringBuilder, start: Int, end: Int): Array<Any> {
        TextExtrasBridge.validateSpanRange(start, end, ssb.length, "getSpans")
        return ssb.getSpans(start, end, Any::class.java).filter(TextExtrasBridge::isKnownSpan).toTypedArray()
    }

    fun spannableGetSpanFlags(ssb: SpannableStringBuilder, span: Any): String? {
        TextExtrasBridge.requireSpan(span, "getSpanFlags")
        val raw = ssb.getSpanFlags(span)
        return if (raw == 0) null else TextExtrasBridge.spanFlagName(raw)
    }
}
