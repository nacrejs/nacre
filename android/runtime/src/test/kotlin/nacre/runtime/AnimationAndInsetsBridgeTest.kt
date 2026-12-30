package nacre.runtime

import android.animation.ValueAnimator
import android.view.WindowManager
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class AnimationAndInsetsBridgeTest {

    @Test
    fun animationEnumsAndSoftInputModesMapCleanly() {
        assertEquals(ValueAnimator.RESTART, AnimationEnums.repeatModeCode("restart"))
        assertEquals(ValueAnimator.REVERSE, AnimationEnums.repeatModeCode("reverse"))
        assertNull(AnimationEnums.repeatModeCode("pingpong"))

        assertTrue(AnimationEnums.isAnimatableProperty("translationX"))
        assertTrue(AnimationEnums.isAnimatableProperty("scrollY"))
        assertFalse(AnimationEnums.isAnimatableProperty("backgroundColor"))

        assertEquals(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE, AnimationEnums.softInputAdjustBits("resize"))
        assertEquals("pan", AnimationEnums.softInputAdjustName(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_PAN))
        assertNull(AnimationEnums.softInputAdjustBits("scroll"))
    }

    @Test
    fun cssColorHelperParsesAndFormatsColors() {
        assertEquals(0xff000000.toInt(), CssColorHelper.parse("#000000"))
        assertEquals(0xffffffff.toInt(), CssColorHelper.parse("rgb(255, 255, 255)"))
        assertEquals(0x80ff0000.toInt(), CssColorHelper.parse("rgba(255, 0, 0, 0.502)"))
        assertEquals("#ff0000", CssColorHelper.format(0xffff0000.toInt()))
        assertNull(CssColorHelper.parse("nope"))
    }

    @Test
    fun insetsAnimationSubscriptionTrackerCountsAllFourEventTypes() {
        var attached = 0
        var detached = 0
        val tracker = InsetsAnimationSubscriptionTracker(
            attach = { attached++ },
            detach = { detached++ },
        )

        val act = Any()
        assertFalse(tracker.subscribe(act, "layout", true))
        assertTrue(tracker.subscribe(act, "windowinsetsanimationprepare", true))
        assertEquals(1, attached)
        assertTrue(tracker.subscribe(act, "windowinsetsanimationend", true))
        assertEquals(1, attached)

        assertTrue(tracker.subscribe(act, "windowinsetsanimationprepare", false))
        assertEquals(0, detached)
        assertTrue(tracker.subscribe(act, "windowinsetsanimationend", false))
        assertEquals(1, detached)
    }

    @Test
    fun durationScaleTrackerDeduplicatesRepeatedNotifications() {
        val seen = mutableListOf<Float>()
        val tracker = DurationScaleTracker { seen += it }
        assertTrue(tracker.update(1.0f))
        assertFalse(tracker.update(1.0f))
        assertTrue(tracker.update(0.0f))
        assertEquals(listOf(1.0f, 0.0f), seen)
    }

    @Test
    fun activityAnimatorRegistryCancelsTrackedAnimatorsOnActivityDestroy() {
        val actA = object : android.app.Activity() {}
        val actB = object : android.app.Activity() {}
        var cancelledA = 0
        var cancelledB = 0
        val registry = ActivityAnimatorRegistry()

        registry.track(actA) { cancelledA++ }
        registry.track(actB) { cancelledB++ }
        registry.cancelAll(actA)

        assertEquals(1, cancelledA)
        assertEquals(0, cancelledB)

        // Second call for actA is idempotent
        registry.cancelAll(actA)
        assertEquals(1, cancelledA)
    }
}
