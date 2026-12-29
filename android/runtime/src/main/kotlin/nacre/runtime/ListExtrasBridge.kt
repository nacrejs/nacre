// Support helpers and coordinators for RecyclerView ItemAnimator, SnapHelper, ItemDecoration,
// DividerItemDecoration, GridLayoutManager.SpanSizeLookup, StaggeredGridLayoutManager extras,
// ItemTouchHelper, and View scrolling/overscroll controls.
package nacre.runtime

import android.graphics.Rect
import android.view.View
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.ItemTouchHelper
import androidx.recyclerview.widget.RecyclerView
import androidx.recyclerview.widget.StaggeredGridLayoutManager
import java.util.IdentityHashMap
import kotlin.math.floor

internal object ListExtrasBridge {
    fun overScrollModeCode(name: String): Int = when (name) {
        "always" -> View.OVER_SCROLL_ALWAYS
        "ifContentScrolls" -> View.OVER_SCROLL_IF_CONTENT_SCROLLS
        "never" -> View.OVER_SCROLL_NEVER
        else -> throw NacreTypeError(
            "overScrollMode has no value \"$name\"; expected one of: always / ifContentScrolls / never",
        )
    }

    fun overScrollModeName(code: Int): String = when (code) {
        View.OVER_SCROLL_ALWAYS -> "always"
        View.OVER_SCROLL_IF_CONTENT_SCROLLS -> "ifContentScrolls"
        View.OVER_SCROLL_NEVER -> "never"
        else -> "always"
    }

    fun gapStrategyCode(name: String): Int = when (name) {
        "none" -> StaggeredGridLayoutManager.GAP_HANDLING_NONE
        "moveItemsBetweenSpans" -> StaggeredGridLayoutManager.GAP_HANDLING_MOVE_ITEMS_BETWEEN_SPANS
        else -> throw NacreTypeError(
            "gapStrategy has no value \"$name\"; expected one of: none / moveItemsBetweenSpans",
        )
    }

    fun gapStrategyName(code: Int): String = when (code) {
        StaggeredGridLayoutManager.GAP_HANDLING_NONE -> "none"
        else -> "moveItemsBetweenSpans"
    }

    fun validateDuration(ms: Double, what: String): Long {
        if (!ms.isFinite() || floor(ms) != ms) {
            throw NacreTypeError("$what must be a non-negative integer")
        }
        if (ms < 0.0) {
            throw NacreRangeError("$what must be non-negative, got $ms")
        }
        return ms.toLong()
    }

    fun validateDecorationIndex(index: Int, count: Int, allowEnd: Boolean) {
        val max = if (allowEnd) count else count - 1
        if (index < 0 || index > max) {
            throw NacreRangeError("decoration index $index out of range for count $count")
        }
    }
}

internal class NacreRecyclerItemDecoration(
    left: Int = 0,
    top: Int = 0,
    right: Int = 0,
    bottom: Int = 0,
    private var hasCallback: Boolean = false,
    private val onDynamicOffsets: ((view: View, position: Int, itemCount: Int, outRect: Rect) -> Unit)? = null,
    private val onDispose: () -> Unit = {},
) : RecyclerView.ItemDecoration() {

    private var staticLeft = left
    private var staticTop = top
    private var staticRight = right
    private var staticBottom = bottom
    private var disposed = false

    fun setStaticOffsets(left: Int, top: Int, right: Int, bottom: Int) {
        staticLeft = left
        staticTop = top
        staticRight = right
        staticBottom = bottom
    }

    fun staticOffsets(): IntArray = intArrayOf(staticLeft, staticTop, staticRight, staticBottom)

    fun computeStaticOffsets(outRect: Rect) {
        outRect.set(staticLeft, staticTop, staticRight, staticBottom)
    }

    fun hasOffsetsCallback(): Boolean = hasCallback && !disposed

    override fun getItemOffsets(outRect: Rect, view: View, parent: RecyclerView, state: RecyclerView.State) {
        if (disposed) {
            outRect.set(0, 0, 0, 0)
            return
        }
        val dynamic = onDynamicOffsets
        if (hasCallback && dynamic != null) {
            val pos = parent.getChildAdapterPosition(view)
            val count = state.itemCount
            dynamic(view, pos, count, outRect)
        } else {
            computeStaticOffsets(outRect)
        }
    }

    fun dispose() {
        if (disposed) return
        disposed = true
        hasCallback = false
        onDispose()
    }
}

internal class NacreItemTouchCallback(
    private val staticDragDirs: Int,
    private val staticSwipeDirs: Int,
    private val longPressDrag: Boolean,
    private val itemViewSwipe: Boolean,
    private val onGetMovementFlags: ((RecyclerView, View) -> Int)? = null,
    private val onMoveItem: ((fromPos: Int, toPos: Int) -> Boolean)? = null,
    private val onMoveWithViews: ((RecyclerView, View, View, Int, Int) -> Boolean)? = null,
    private val onSwipeItem: ((direction: Int, position: Int) -> Unit)? = null,
    private val onSwipeWithView: ((View, Int, Int) -> Unit)? = null,
    private val onSelected: ((View?, Int) -> Unit)? = null,
    private val onClear: ((RecyclerView, View) -> Unit)? = null,
    private val onDispose: () -> Unit = {},
) : ItemTouchHelper.Callback() {

    private var disposed = false

    override fun isLongPressDragEnabled(): Boolean = !disposed && longPressDrag

    override fun isItemViewSwipeEnabled(): Boolean = !disposed && itemViewSwipe

    internal fun computeMovementFlagsForTest(): Int = makeMovementFlags(staticDragDirs, staticSwipeDirs)

    internal fun handleMoveForTest(fromPos: Int, toPos: Int): Boolean {
        if (disposed) return false
        return onMoveItem?.invoke(fromPos, toPos) ?: false
    }

    internal fun handleSwipeForTest(direction: Int, position: Int) {
        if (disposed) return
        onSwipeItem?.invoke(direction, position)
    }

    override fun getMovementFlags(recyclerView: RecyclerView, viewHolder: RecyclerView.ViewHolder): Int {
        if (disposed) return 0
        val dynamic = onGetMovementFlags
        if (dynamic != null) {
            return dynamic(recyclerView, viewHolder.itemView)
        }
        return makeMovementFlags(staticDragDirs, staticSwipeDirs)
    }

    override fun onMove(
        recyclerView: RecyclerView,
        viewHolder: RecyclerView.ViewHolder,
        target: RecyclerView.ViewHolder,
    ): Boolean {
        if (disposed) return false
        val fromPos = viewHolder.bindingAdapterPosition
        val toPos = target.bindingAdapterPosition
        val withViews = onMoveWithViews
        if (withViews != null) {
            return withViews(recyclerView, viewHolder.itemView, target.itemView, fromPos, toPos)
        }
        return onMoveItem?.invoke(fromPos, toPos) ?: false
    }

    override fun onSwiped(viewHolder: RecyclerView.ViewHolder, direction: Int) {
        if (disposed) return
        val pos = viewHolder.bindingAdapterPosition
        val withView = onSwipeWithView
        if (withView != null) {
            withView(viewHolder.itemView, direction, pos)
        } else {
            onSwipeItem?.invoke(direction, pos)
        }
    }

    override fun onSelectedChanged(viewHolder: RecyclerView.ViewHolder?, actionState: Int) {
        super.onSelectedChanged(viewHolder, actionState)
        if (disposed) return
        onSelected?.invoke(viewHolder?.itemView, actionState)
    }

    override fun clearView(recyclerView: RecyclerView, viewHolder: RecyclerView.ViewHolder) {
        super.clearView(recyclerView, viewHolder)
        if (disposed) return
        onClear?.invoke(recyclerView, viewHolder.itemView)
    }

    fun dispose() {
        if (disposed) return
        disposed = true
        onDispose()
    }
}

internal class ListExtrasCoordinator(
    private val intern: (Any) -> Long,
    private val invokeCallbackNow: (Int, String) -> Unit,
    private val releaseCallback: (Int) -> Unit,
) {
    private val spanCallbacks = IdentityHashMap<GridLayoutManager, Int>()
    private val decorations = HashSet<NacreRecyclerItemDecoration>()
    private val touchHelpers = IdentityHashMap<ItemTouchHelper, NacreItemTouchCallback>()
    private val touchHelperViews = IdentityHashMap<ItemTouchHelper, RecyclerView>()

    private var pendingSpanSize: Int = 1
    private val pendingOffsets = IntArray(4)
    private var pendingMovementFlags: Int = 0
    private var pendingMoveAccepted: Boolean = false
    private val callbackViews = arrayOfNulls<View>(3)

    fun consumeCallbackView(slot: Int): View? {
        if (slot !in 0..2) return null
        val v = callbackViews[slot]
        callbackViews[slot] = null
        return v
    }

    fun setPendingSpanSize(size: Int) {
        pendingSpanSize = size.coerceAtLeast(1)
    }

    fun setPendingOffsets(left: Int, top: Int, right: Int, bottom: Int) {
        pendingOffsets[0] = left
        pendingOffsets[1] = top
        pendingOffsets[2] = right
        pendingOffsets[3] = bottom
    }

    fun setPendingMovementFlags(dragDirs: Int, swipeDirs: Int) {
        pendingMovementFlags = ItemTouchHelper.Callback.makeMovementFlags(dragDirs, swipeDirs)
    }

    fun setPendingMoveResult(moved: Boolean) {
        pendingMoveAccepted = moved
    }

    fun setSpanSizeLookup(glm: GridLayoutManager, callbackId: Int) {
        spanCallbacks.remove(glm)?.let { releaseCallback(it) }
        if (callbackId <= 0) {
            glm.spanSizeLookup = GridLayoutManager.DefaultSpanSizeLookup()
            return
        }
        spanCallbacks[glm] = callbackId
        glm.spanSizeLookup = object : GridLayoutManager.SpanSizeLookup() {
            override fun getSpanSize(position: Int): Int {
                pendingSpanSize = 1
                invokeCallbackNow(callbackId, "[$position]")
                return pendingSpanSize
            }
        }
    }

    fun createItemDecoration(
        left: Int,
        top: Int,
        right: Int,
        bottom: Int,
        callbackId: Int,
    ): NacreRecyclerItemDecoration {
        lateinit var deco: NacreRecyclerItemDecoration
        deco = NacreRecyclerItemDecoration(
            left = left,
            top = top,
            right = right,
            bottom = bottom,
            hasCallback = callbackId > 0,
            onDynamicOffsets = if (callbackId > 0) { view, position, itemCount, outRect ->
                pendingOffsets.fill(0)
                callbackViews[0] = view
                try {
                    invokeCallbackNow(callbackId, "[$position,$itemCount]")
                } finally {
                    callbackViews[0] = null
                }
                outRect.set(pendingOffsets[0], pendingOffsets[1], pendingOffsets[2], pendingOffsets[3])
            } else null,
            onDispose = {
                decorations.remove(deco)
                if (callbackId > 0) releaseCallback(callbackId)
            },
        )
        decorations.add(deco)
        return deco
    }

    fun createItemTouchHelper(
        staticDragDirs: Int,
        staticSwipeDirs: Int,
        longPressDrag: Boolean,
        itemViewSwipe: Boolean,
        movementCbId: Int,
        moveCbId: Int,
        swipeCbId: Int,
        selectedCbId: Int,
        clearCbId: Int,
    ): ItemTouchHelper {
        lateinit var helper: ItemTouchHelper
        val cb = NacreItemTouchCallback(
            staticDragDirs = staticDragDirs,
            staticSwipeDirs = staticSwipeDirs,
            longPressDrag = longPressDrag,
            itemViewSwipe = itemViewSwipe,
            onGetMovementFlags = if (movementCbId > 0) { rv, view ->
                pendingMovementFlags = 0
                callbackViews[2] = rv
                callbackViews[0] = view
                try {
                    invokeCallbackNow(movementCbId, "[]")
                } finally {
                    callbackViews[2] = null
                    callbackViews[0] = null
                }
                pendingMovementFlags
            } else null,
            onMoveWithViews = if (moveCbId > 0) { rv, src, tgt, fromPos, toPos ->
                pendingMoveAccepted = false
                callbackViews[2] = rv
                callbackViews[0] = src
                callbackViews[1] = tgt
                try {
                    invokeCallbackNow(moveCbId, "[$fromPos,$toPos]")
                } finally {
                    callbackViews[2] = null
                    callbackViews[0] = null
                    callbackViews[1] = null
                }
                pendingMoveAccepted
            } else null,
            onSwipeWithView = if (swipeCbId > 0) { view, direction, position ->
                callbackViews[0] = view
                try {
                    invokeCallbackNow(swipeCbId, "[$direction,$position]")
                } finally {
                    callbackViews[0] = null
                }
            } else null,
            onSelected = if (selectedCbId > 0) { view, actionState ->
                callbackViews[0] = view
                try {
                    invokeCallbackNow(selectedCbId, "[$actionState]")
                } finally {
                    callbackViews[0] = null
                }
            } else null,
            onClear = if (clearCbId > 0) { rv, view ->
                callbackViews[2] = rv
                callbackViews[0] = view
                try {
                    invokeCallbackNow(clearCbId, "[]")
                } finally {
                    callbackViews[2] = null
                    callbackViews[0] = null
                }
            } else null,
            onDispose = {
                touchHelpers.remove(helper)
                touchHelperViews.remove(helper)
                if (movementCbId > 0) releaseCallback(movementCbId)
                if (moveCbId > 0) releaseCallback(moveCbId)
                if (swipeCbId > 0) releaseCallback(swipeCbId)
                if (selectedCbId > 0) releaseCallback(selectedCbId)
                if (clearCbId > 0) releaseCallback(clearCbId)
            },
        )
        helper = ItemTouchHelper(cb)
        touchHelpers[helper] = cb
        return helper
    }

    fun attachItemTouchHelper(helper: ItemTouchHelper, rv: RecyclerView?) {
        helper.attachToRecyclerView(rv)
        if (rv == null) touchHelperViews.remove(helper) else touchHelperViews[helper] = rv
    }

    fun startDragOrSwipe(helper: ItemTouchHelper, view: View, drag: Boolean) {
        val rv = touchHelperViews[helper]
            ?: throw IllegalStateException("ItemTouchHelper is not attached to a RecyclerView")
        val holder = rv.getChildViewHolder(view)
            ?: throw NacreTypeError("view is not a child ViewHolder of the attached RecyclerView")
        if (drag) helper.startDrag(holder) else helper.startSwipe(holder)
    }

    fun disposeItemTouchHelper(helper: ItemTouchHelper) {
        touchHelpers[helper]?.dispose()
    }

    fun close() {
        for (cbId in spanCallbacks.values) releaseCallback(cbId)
        spanCallbacks.clear()
        for (deco in decorations.toList()) deco.dispose()
        decorations.clear()
        for (cb in touchHelpers.values.toList()) cb.dispose()
        touchHelpers.clear()
        touchHelperViews.clear()
    }
}
