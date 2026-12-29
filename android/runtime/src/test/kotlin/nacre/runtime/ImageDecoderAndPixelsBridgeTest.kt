package nacre.runtime

import android.graphics.ImageDecoder
import android.graphics.drawable.AnimatedImageDrawable
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ImageDecoderAndPixelsBridgeTest {

    @Test
    fun imageDecoderOptionsValidateAndMapEnums() {
        assertEquals(ImageDecoder.ALLOCATOR_SOFTWARE, ImageDecoderBridge.allocatorCode("software"))
        assertEquals(ImageDecoder.ALLOCATOR_HARDWARE, ImageDecoderBridge.allocatorCode("hardware"))
        assertEquals(ImageDecoder.MEMORY_POLICY_LOW_RAM, ImageDecoderBridge.memoryPolicyCode("lowRam"))

        var threwConflict = false
        try {
            ImageDecoderBridge.parseOptions(
                """{"targetSize":{"width":10,"height":10},"targetSampleSize":2}""",
            )
        } catch (_: NacreTypeError) {
            threwConflict = true
        }
        assertTrue(threwConflict)

        var threwRange = false
        try {
            ImageDecoderBridge.parseOptions("""{"targetSampleSize":0}""")
        } catch (_: NacreRangeError) {
            threwRange = true
        }
        assertTrue(threwRange)
    }

    @Test
    fun bitmapPixelCodecConvertsArgbAndRgbaAndValidatesRect() {
        val argb = intArrayOf(
            0xffff0000.toInt(),
            0x8000ff00.toInt(),
            0x000000ff,
            0xffffffff.toInt(),
        )
        val rgba = BitmapPixelCodec.argbToRgbaBytes(argb)
        assertEquals(16, rgba.size)
        assertArrayEquals(
            byteArrayOf(
                255.toByte(), 0, 0, 255.toByte(),
                0, 255.toByte(), 0, 128.toByte(),
                0, 0, 255.toByte(), 0,
                255.toByte(), 255.toByte(), 255.toByte(), 255.toByte(),
            ),
            rgba,
        )
        assertArrayEquals(argb, BitmapPixelCodec.rgbaBytesToArgb(rgba))

        var threwBounds = false
        try {
            BitmapPixelCodec.validateRect(10, 10, 9, 0, 2, 1)
        } catch (_: NacreRangeError) {
            threwBounds = true
        }
        assertTrue(threwBounds)
    }

    @Test
    fun animatedImageCoordinatorMapsRepeatCountAndTracksSubscriptions() {
        assertEquals(AnimatedImageDrawable.REPEAT_INFINITE, AnimatedImageCoordinator.repeatCountCode("infinite"))
        assertEquals(3, AnimatedImageCoordinator.repeatCountCode(3))

        var threwNeg = false
        try {
            AnimatedImageCoordinator.repeatCountCode(-1)
        } catch (_: NacreRangeError) {
            threwNeg = true
        }
        assertTrue(threwNeg)

        var reg = 0
        var unreg = 0
        val coord = AnimatedImageCoordinator(
            register = { reg++ },
            unregister = { unreg++ },
        )
        val target = Any()
        assertFalse(coord.subscribe(target, "other", true))
        assertTrue(coord.subscribe(target, "animationstart", true))
        assertEquals(1, reg)
        assertTrue(coord.subscribe(target, "animationend", true))
        assertEquals(1, reg)

        assertTrue(coord.subscribe(target, "animationstart", false))
        assertEquals(0, unreg)
        assertTrue(coord.subscribe(target, "animationend", false))
        assertEquals(1, unreg)
    }
}
