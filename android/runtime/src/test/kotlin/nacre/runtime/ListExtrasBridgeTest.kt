package nacre.runtime

import android.app.Activity
import android.view.View
import androidx.recyclerview.widget.ItemTouchHelper
import androidx.recyclerview.widget.StaggeredGridLayoutManager
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ListExtrasBridgeTest {

    private class FakeActivity : Activity()

    @Test
    fun enumMappingsAndBoundsValidatorsCheckErrors() {
        assertEquals(View.OVER_SCROLL_ALWAYS, ListExtrasBridge.overScrollModeCode("always"))
        assertEquals(View.OVER_SCROLL_IF_CONTENT_SCROLLS, ListExtrasBridge.overScrollModeCode("ifContentScrolls"))
        assertEquals(View.OVER_SCROLL_NEVER, ListExtrasBridge.overScrollModeCode("never"))
        assertEquals("never", ListExtrasBridge.overScrollModeName(View.OVER_SCROLL_NEVER))

        var threwMode = false
        try {
            ListExtrasBridge.overScrollModeCode("invalid")
        } catch (_: NacreTypeError) {
            threwMode = true
        }
        assertTrue(threwMode)

        assertEquals(StaggeredGridLayoutManager.GAP_HANDLING_NONE, ListExtrasBridge.gapStrategyCode("none"))
        assertEquals(
            StaggeredGridLayoutManager.GAP_HANDLING_MOVE_ITEMS_BETWEEN_SPANS,
            ListExtrasBridge.gapStrategyCode("moveItemsBetweenSpans"),
        )
        assertEquals("moveItemsBetweenSpans", ListExtrasBridge.gapStrategyName(StaggeredGridLayoutManager.GAP_HANDLING_MOVE_ITEMS_BETWEEN_SPANS))

        var threwGap = false
        try {
            ListExtrasBridge.gapStrategyCode("bogus")
        } catch (_: NacreTypeError) {
            threwGap = true
        }
        assertTrue(threwGap)

        assertEquals(0L, ListExtrasBridge.validateDuration(0.0, "addDuration"))
        var threwNegDur = false
        try {
            ListExtrasBridge.validateDuration(-1.0, "addDuration")
        } catch (_: NacreRangeError) {
            threwNegDur = true
        }
        assertTrue(threwNegDur)

        ListExtrasBridge.validateDecorationIndex(0, 2, allowEnd = false)
        ListExtrasBridge.validateDecorationIndex(2, 2, allowEnd = true)
        var threwIdx = false
        try {
            ListExtrasBridge.validateDecorationIndex(2, 2, allowEnd = false)
        } catch (_: NacreRangeError) {
            threwIdx = true
        }
        assertTrue(threwIdx)
    }

    @Test
    fun itemDecorationAppliesStaticOffsetsAndCleansCallbackOnDispose() {
        val deco = NacreRecyclerItemDecoration(left = 8, top = 4, right = 8, bottom = 12)
        val out = deco.staticOffsets()
        assertEquals(8, out[0])
        assertEquals(4, out[1])
        assertEquals(8, out[2])
        assertEquals(12, out[3])

        deco.setStaticOffsets(1, 2, 3, 4)
        val updated = deco.staticOffsets()
        assertEquals(1, updated[0])
        assertEquals(4, updated[3])

        var disposed = 0
        val cbDeco = NacreRecyclerItemDecoration(
            left = 0,
            top = 0,
            right = 0,
            bottom = 0,
            hasCallback = true,
            onDispose = { disposed++ },
        )
        assertTrue(cbDeco.hasOffsetsCallback())
        cbDeco.dispose()
        assertFalse(cbDeco.hasOffsetsCallback())
        assertEquals(1, disposed)
    }

    @Test
    fun itemTouchCallbackTracksFlagsMoveSwipeAndDispose() {
        var moved = false
        var swipedDir = -1
        var disposed = 0
        val helper = NacreItemTouchCallback(
            staticDragDirs = ItemTouchHelper.UP or ItemTouchHelper.DOWN,
            staticSwipeDirs = ItemTouchHelper.END,
            longPressDrag = true,
            itemViewSwipe = false,
            onGetMovementFlags = null,
            onMoveItem = { from, to ->
                moved = from == 1 && to == 2
                moved
            },
            onSwipeItem = { dir, _ -> swipedDir = dir },
            onSelected = null,
            onClear = null,
            onDispose = { disposed++ },
        )

        assertTrue(helper.isLongPressDragEnabled)
        assertFalse(helper.isItemViewSwipeEnabled)
        val flags = helper.computeMovementFlagsForTest()
        assertTrue((flags shr 16) != 0) // drag bits
        assertTrue(((flags shr 8) and 0xff) != 0) // swipe bits

        assertTrue(helper.handleMoveForTest(1, 2))
        assertTrue(moved)
        helper.handleSwipeForTest(ItemTouchHelper.END, 4)
        assertEquals(ItemTouchHelper.END, swipedDir)

        helper.dispose()
        assertEquals(1, disposed)
    }
}
