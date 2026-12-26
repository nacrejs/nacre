package nacre.runtime

import android.graphics.PorterDuff
import android.graphics.Shader
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Test

class DrawingAndTouchValidationTest {

    @Test
    fun camelNormalizesUppercaseEnumsUnderRootLocale() {
        assertEquals("srcAtop", EnumTable.camel("SRC_ATOP"))
        assertEquals("dstIn", EnumTable.camel("DST_IN"))
        assertEquals("clear", EnumTable.camel("CLEAR"))
    }

    @Test
    fun sharedShaderTileAndPorterDuffTablesWork() {
        val tiles = DrawingEnums.tileModes
        assertEquals(Shader.TileMode.CLAMP, tiles.forArgument("tileMode", "clamp"))
        assertEquals(Shader.TileMode.MIRROR, tiles.forArgument("tileMode", "mirror"))
        assertThrows(NacreTypeError::class.java) { tiles.forArgument("tileMode", "bogus") }

        val modes = DrawingEnums.porterDuffModes
        assertEquals(PorterDuff.Mode.SRC_ATOP, modes.forArgument("mode", "srcAtop"))
        assertEquals(PorterDuff.Mode.SRC_OVER, modes.forProperty("mode", "srcOver"))
    }

    @Test
    fun requireFiniteNumbersRejectNonFiniteAndWrongTypes() {
        assertEquals(5, requireFiniteInt(5.9, "count"))
        assertThrows(NacreTypeError::class.java) { requireFiniteInt(Double.NaN, "count") }
        assertThrows(NacreTypeError::class.java) { requireFiniteInt(Double.POSITIVE_INFINITY, "count") }
        assertThrows(NacreTypeError::class.java) { requireFiniteInt(null, "count") }

        assertEquals(2.5f, requireFiniteFloat(2.5, "x"))
        assertThrows(NacreTypeError::class.java) { requireFiniteFloat(Double.NaN, "x") }
        assertThrows(NacreTypeError::class.java) { requireFiniteFloat(Double.NEGATIVE_INFINITY, "x") }
        assertThrows(NacreTypeError::class.java) { requireFiniteFloat("2.5", "x") }
    }

    @Test
    fun normalizeBitmapQualityUsesAndroidZeroToHundredIntegers() {
        assertEquals(92, normalizeBitmapQuality(null))
        assertEquals(92, normalizeBitmapQuality(92.8))
        assertEquals(0, normalizeBitmapQuality(0))
        assertEquals(100, normalizeBitmapQuality(100))
        assertThrows(NacreRangeError::class.java) { normalizeBitmapQuality(-1) }
        assertThrows(NacreRangeError::class.java) { normalizeBitmapQuality(101) }
        assertThrows(NacreTypeError::class.java) { normalizeBitmapQuality(Double.NaN) }
        assertThrows(NacreTypeError::class.java) { normalizeBitmapQuality(Double.POSITIVE_INFINITY) }
        assertThrows(NacreTypeError::class.java) { normalizeBitmapQuality("90") }
    }

    @Test
    fun touchInterceptHandlerInvokesDirectlyWithoutGlobalMap() {
        val holder = object : TouchInterceptable {
            override var touchInterceptMode: TouchInterceptMode = TouchInterceptMode.NONE
            override var touchInterceptHandler: TouchInterceptHandler? = null
        }
        assertNull(holder.touchInterceptHandler)
        holder.touchInterceptHandler = TouchInterceptHandler { _, superIntercept, _ -> !superIntercept }
        assertEquals(true, holder.touchInterceptHandler?.shouldIntercept(null, false, 0))
    }
}
