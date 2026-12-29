package nacre.runtime

import android.graphics.Typeface
import android.graphics.text.LineBreaker
import android.os.Build
import android.text.Layout
import android.text.Spanned
import android.view.View
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class TextAndSpannableBridgeTest {

    @Test
    fun textEnumsValidateAndMapAndroidConstants() {
        assertEquals(View.TEXT_ALIGNMENT_CENTER, TextExtrasBridge.textAlignmentCode("center"))
        assertEquals("viewEnd", TextExtrasBridge.textAlignmentName(View.TEXT_ALIGNMENT_VIEW_END))

        var threwAlign = false
        try {
            TextExtrasBridge.textAlignmentCode("middle")
        } catch (_: NacreTypeError) {
            threwAlign = true
        }
        assertTrue(threwAlign)

        assertEquals(Layout.BREAK_STRATEGY_BALANCED, TextExtrasBridge.breakStrategyCode("balanced"))
        assertEquals("highQuality", TextExtrasBridge.breakStrategyName(Layout.BREAK_STRATEGY_HIGH_QUALITY))
        assertEquals(Layout.HYPHENATION_FREQUENCY_FULL, TextExtrasBridge.hyphenationFrequencyCode("full"))
        assertEquals(LineBreaker.JUSTIFICATION_MODE_INTER_WORD, TextExtrasBridge.justificationModeCode("interWord"))
        assertEquals("interWord", TextExtrasBridge.justificationModeName(LineBreaker.JUSTIFICATION_MODE_INTER_WORD))

        assertEquals(Spanned.SPAN_EXCLUSIVE_EXCLUSIVE, TextExtrasBridge.spanFlagCode("exclusiveExclusive"))
        assertEquals("inclusiveInclusive", TextExtrasBridge.spanFlagName(Spanned.SPAN_INCLUSIVE_INCLUSIVE))
        assertEquals(Typeface.BOLD_ITALIC, TextExtrasBridge.styleSpanCode("boldItalic"))
        assertEquals("italic", TextExtrasBridge.styleSpanName(Typeface.ITALIC))
    }

    @Test
    fun validatorsEnforceAutoSizeSelectionAndSpanBounds() {
        val uniform = TextExtrasBridge.parseAutoSizeJson("""{"min":12,"max":36,"step":2}""")
        assertTrue(uniform is TextExtrasBridge.AutoSizeSpec.Uniform)
        uniform as TextExtrasBridge.AutoSizeSpec.Uniform
        assertEquals(12, uniform.minPx)
        assertEquals(36, uniform.maxPx)
        assertEquals(2, uniform.stepPx)

        val preset = TextExtrasBridge.parseAutoSizeJson("""{"sizes":[14,18,24]}""")
        assertTrue(preset is TextExtrasBridge.AutoSizeSpec.Preset)
        assertArrayEquals(intArrayOf(14, 18, 24), (preset as TextExtrasBridge.AutoSizeSpec.Preset).sizesPx)

        var threwAutoRange = false
        try {
            TextExtrasBridge.parseAutoSizeJson("""{"min":30,"max":20,"step":2}""")
        } catch (_: NacreRangeError) {
            threwAutoRange = true
        }
        assertTrue(threwAutoRange)

        var threwEmptyPreset = false
        try {
            TextExtrasBridge.parseAutoSizeJson("""{"sizes":[]}""")
        } catch (_: NacreRangeError) {
            threwEmptyPreset = true
        }
        assertTrue(threwEmptyPreset)

        assertEquals(2 to 5, TextExtrasBridge.clampSelection(2, 10, 5))
        var threwSel = false
        try {
            TextExtrasBridge.clampSelection(4, 2, 5)
        } catch (_: NacreRangeError) {
            threwSel = true
        }
        assertTrue(threwSel)

        TextExtrasBridge.validateSpanRange(0, 3, 5, "setSpan")
        var threwSpan = false
        try {
            TextExtrasBridge.validateSpanRange(2, 6, 5, "setSpan")
        } catch (_: NacreRangeError) {
            threwSpan = true
        }
        assertTrue(threwSpan)

        // SDK check helper for Android 13 / 15 gated enum variants
        if (Build.VERSION.SDK_INT >= 35) {
            assertEquals("interCharacter", TextExtrasBridge.justificationModeName(2))
        }
    }

    @Test
    fun appendAtomicValidatesSpansAndFlagsBeforeMutating() {
        data class AppliedSpan(val span: Any, val start: Int, val end: Int, val flags: Int)

        val validSpan1 = Any()
        val validSpan2 = Any()
        val invalidSpan = Any()
        val existingSpan = Any()
        val isValidSpan: (Any) -> Boolean = { it === validSpan1 || it === validSpan2 || it === existingSpan }

        val text = StringBuilder("Keep")
        val applied = mutableListOf(AppliedSpan(existingSpan, 0, 4, Spanned.SPAN_EXCLUSIVE_INCLUSIVE))

        // Invalid second span: must throw without modifying text or applying validSpan1.
        assertThrows(NacreTypeError::class.java) {
            TextExtrasBridge.appendAtomic(
                currentLength = { text.length },
                appendText = { text.append("X") },
                applySpan = { sp, start, end, flags -> applied += AppliedSpan(sp, start, end, flags) },
                spans = arrayOf(validSpan1, invalidSpan),
                flagName = "exclusiveExclusive",
                isSpan = isValidSpan,
            )
        }
        assertEquals("Keep", text.toString())
        assertEquals(listOf(AppliedSpan(existingSpan, 0, 4, Spanned.SPAN_EXCLUSIVE_INCLUSIVE)), applied)

        // Invalid flag name: must throw without modifying text or spans.
        assertThrows(NacreTypeError::class.java) {
            TextExtrasBridge.appendAtomic(
                currentLength = { text.length },
                appendText = { text.append("Y") },
                applySpan = { sp, start, end, flags -> applied += AppliedSpan(sp, start, end, flags) },
                spans = arrayOf(validSpan1),
                flagName = "badFlag",
                isSpan = isValidSpan,
            )
        }
        assertEquals("Keep", text.toString())
        assertEquals(listOf(AppliedSpan(existingSpan, 0, 4, Spanned.SPAN_EXCLUSIVE_INCLUSIVE)), applied)

        // Valid append: appends text and applies all spans with the expected bounds.
        TextExtrasBridge.appendAtomic(
            currentLength = { text.length },
            appendText = { text.append("More") },
            applySpan = { sp, start, end, flags -> applied += AppliedSpan(sp, start, end, flags) },
            spans = arrayOf(validSpan1, validSpan2),
            flagName = "inclusiveInclusive",
            isSpan = isValidSpan,
        )
        assertEquals("KeepMore", text.toString())
        assertEquals(3, applied.size)
        assertEquals(AppliedSpan(validSpan1, 4, 8, Spanned.SPAN_INCLUSIVE_INCLUSIVE), applied[1])
        assertEquals(AppliedSpan(validSpan2, 4, 8, Spanned.SPAN_INCLUSIVE_INCLUSIVE), applied[2])
    }

    @Test
    fun requireSpanRejectsNonSpanObjectsConsistently() {
        val valid = Any()
        val other = Any()
        TextExtrasBridge.requireSpan(valid, "removeSpan") { it === valid }
        assertThrows(NacreTypeError::class.java) {
            TextExtrasBridge.requireSpan(other, "removeSpan") { it === valid }
        }
    }
}
