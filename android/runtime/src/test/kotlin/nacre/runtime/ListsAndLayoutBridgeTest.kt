package nacre.runtime

import android.app.Activity
import android.view.View
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ListsAndLayoutBridgeTest {

    private class FakeActivity : Activity()

    @Test
    fun recyclerAdapterBridgeTracksCountsViewTypesAndRecyclesCleanly() {
        val created = mutableListOf<Pair<Int, Int>>()
        val bound = mutableListOf<Pair<Int, Int>>()
        val recycled = mutableListOf<Int>()

        lateinit var adapter: NacreRecyclerAdapter
        val act = FakeActivity()
        adapter = NacreRecyclerAdapter(
            onCreateRequest = { slotId, viewType ->
                created += slotId to viewType
                val v = View(act)
                adapter.deliverCreatedView(slotId, v, viewKey = 100 + slotId)
            },
            onBindRequest = { viewKey, position ->
                bound += viewKey to position
            },
            onRecycleRequest = { viewKey ->
                recycled += viewKey
            },
            onViewTypeRequest = { pos ->
                if (pos % 2 == 0) 1 else 2
            },
        )

        adapter.updateItemCount(5)
        assertEquals(5, adapter.itemCount)
        assertEquals(1, adapter.getItemViewType(0))
        assertEquals(2, adapter.getItemViewType(1))

        val vh = adapter.createHolderForTest(viewType = 1)
        assertEquals(1, created.size)
        assertEquals(1, vh.viewKey.let { if (it >= 100) 1 else 0 })

        adapter.onBindViewHolder(vh, 3)
        assertEquals(listOf(vh.viewKey to 3), bound)

        adapter.onViewRecycled(vh)
        assertEquals(listOf(vh.viewKey), recycled)

        adapter.dispose()
        assertEquals(0, adapter.itemCount)
    }

    @Test
    fun scrollStateNameMapsRecyclerViewStates() {
        assertEquals("idle", ViewEventBridge.scrollStateName(0))
        assertEquals("dragging", ViewEventBridge.scrollStateName(1))
        assertEquals("settling", ViewEventBridge.scrollStateName(2))
        assertFalse(ViewEventBridge.scrollStateName(99) == "dragging")
        assertTrue(ViewEventBridge.scrollStateName(99) == "idle")
    }
}
