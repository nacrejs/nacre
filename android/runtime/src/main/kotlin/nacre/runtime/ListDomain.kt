// The list group: RecyclerView, plus the layout managers and the add/remove/move animations
// attached to it. The JS side is in builtin/parts/40-list.js.
//
// Adapter is not bound: each native list gets an Adapter of the runtime's own (of the ListAdapter
// kind) when it is created, and its content is a snapshot passed by JS (two arrays: keys and
// viewTypes); each new snapshot is compared with the old one by DiffUtil, and the additions,
// removals and moves are handed to the system. Cells are created by JS: when the system needs a new
// kind of cell the internal event @createview is dispatched synchronously, and JS creates the cell
// and, within the same dispatch, calls @provide to hand back the cell's native view; when an item
// needs to be filled,
// @bindview is dispatched synchronously. When the recycled view pool drops a cell, @cellrelease is
//   sent (deferred to the next turn) and JS lets go of it.
//
// Layout managers and animations are pure state in JS: this side builds the native objects from
// what JS passes; when the same layout manager (same id) is passed again it is modified in place
// rather than rebuilt (rebuilding would lose the scroll position). Lengths have already been
// converted to pixels by JS.
package nacre.runtime

import android.content.Context
import android.graphics.Canvas
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.ItemTouchHelper
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.LinearSnapHelper
import androidx.recyclerview.widget.PagerSnapHelper
import androidx.recyclerview.widget.RecyclerView
import androidx.recyclerview.widget.SnapHelper
import androidx.recyclerview.widget.StaggeredGridLayoutManager
import java.lang.ref.WeakReference
import java.util.WeakHashMap

internal class ListDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(RecyclerView::class.java to "RecyclerView")

    // orientation uses ViewDomain's table (horizontal / vertical) to check names in JS; the values
    // are the same (0, 1)
    private val gapStrategies = EnumTable(
        "none" to StaggeredGridLayoutManager.GAP_HANDLING_NONE,
        "moveItemsBetweenSpans" to StaggeredGridLayoutManager.GAP_HANDLING_MOVE_ITEMS_BETWEEN_SPANS,
    )

    // Where it stops after release or fling. Named by effect: center is LinearSnapHelper, page is
    // PagerSnapHelper
    private val snaps = EnumTable("none" to SNAP_NONE, "center" to SNAP_CENTER, "page" to SNAP_PAGE)

    // Drag and swipe directions (a bitmask, one name per bit). start / end follow the layout
    // direction
    private val touchDirections = EnumTable(
        "up" to ItemTouchHelper.UP,
        "down" to ItemTouchHelper.DOWN,
        "left" to ItemTouchHelper.LEFT,
        "right" to ItemTouchHelper.RIGHT,
        "start" to ItemTouchHelper.START,
        "end" to ItemTouchHelper.END,
    )

    private val dividerOrientations = EnumTable(
        "vertical" to ListDecorHelper.DIVIDER_VERTICAL,
        "horizontal" to ListDecorHelper.DIVIDER_HORIZONTAL,
        "both" to ListDecorHelper.DIVIDER_BOTH,
    )

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "gapStrategy" to gapStrategies,
        "snap" to snaps,
        "itemTouchDirection" to touchDirections,
        "dividerOrientation" to dividerOrientations,
    )

    private val main = Handler(Looper.getMainLooper())
    private val decorHelper = ListDecorHelper(this)
    private val animatorHelper = ListAnimatorHelper(this, host)

    // Cell ids: one per system ViewHolder; JS uses them to match cell views
    private var nextHolder = 1

    // ---- Construction ----

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? {
        val context = objects.getOrNull(0) as? Context
            ?: throw NacreTypeError("new $className: argument 1 must be a Context")
        if (className != "RecyclerView") throw NacreTypeError("Illegal constructor: $className cannot be constructed")
        // No themed default style: view defaults are Android's unthemed constants
        val rv = NacreRecyclerView(context)
        val adapter = ItemsAdapter(rv)
        rv.adapter = adapter
        rv.setRecycledViewPool(Pool(rv))
        return rv
    }

    // ---- Reading ----

    override fun read(target: Any, name: String): String? {
        val rv = target as? RecyclerView ?: return null
        return when (name) {
            "scrollState" -> when (rv.scrollState) {
                RecyclerView.SCROLL_STATE_DRAGGING -> "\"dragging\""
                RecyclerView.SCROLL_STATE_SETTLING -> "\"settling\""
                else -> "\"idle\""
            }
            // Pixels; JS converts to dp
            "verticalScrollOffset" -> rv.computeVerticalScrollOffset().toString()
            "verticalScrollRange" -> rv.computeVerticalScrollRange().toString()
            "verticalScrollExtent" -> rv.computeVerticalScrollExtent().toString()
            "horizontalScrollOffset" -> rv.computeHorizontalScrollOffset().toString()
            "horizontalScrollRange" -> rv.computeHorizontalScrollRange().toString()
            "horizontalScrollExtent" -> rv.computeHorizontalScrollExtent().toString()
            "snapPosition" -> {
                val helper = rv.onFlingListener as? SnapHelper ?: return "null"
                val lm = rv.layoutManager ?: return "null"
                val view = helper.findSnapView(lm) ?: return "null"
                val position = lm.getPosition(view)
                if (position == RecyclerView.NO_POSITION) "null" else position.toString()
            }
            else -> null
        }
    }

    // ---- Writing ----

    override fun write(target: Any, name: String, value: Any?): Boolean {
        val rv = target as? RecyclerView ?: return false
        when (name) {
            "items" -> {
                val pair = value as? List<*> ?: throw NacreTypeError("items: expected [keys, viewTypes]")
                val keys = strings(pair.getOrNull(0), "items")
                val types = strings(pair.getOrNull(1), "items")
                if (keys.size != types.size) throw NacreTypeError("items: keys and viewTypes differ in length")
                adapterOf(rv).submit(keys, types)
            }
            "hasFixedSize" -> rv.setHasFixedSize(value as? Boolean ?: throw NacreTypeError("hasFixedSize must be a boolean"))
            "itemViewCacheSize" -> rv.setItemViewCacheSize(int(value, name))
            "snap" -> setSnap(rv, snaps.forProperty(name, value))
            else -> return false
        }
        return true
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        val rv = target as? RecyclerView ?: return null
        when (name) {
            "@provide" -> adapterOf(rv).provided = objects.getOrNull(0) as? View
            "@cellLayout" -> cellLayout(rv, objects.getOrNull(0) as? View
                ?: throw NacreTypeError("@cellLayout: argument 1 must be a View"), args.getOrNull(1) as? Map<*, *>)
            "@layoutManager" -> setLayoutManager(rv, args.getOrNull(0) as? Map<*, *>)
            "@itemAnimator" -> animatorHelper.setItemAnimator(rv, args.getOrNull(0) as? Map<*, *>)
            "@animatorEnd" -> animatorHelper.endAnimation(rv, objects.getOrNull(0) as? View)
            "@animatorEndAll" -> animatorHelper.endAnimations(rv)
            "@animatorIsRunning" -> return animatorHelper.isRunning(rv).toString()
            "@animatorFinish" -> animatorHelper.finish(rv, int(args.getOrNull(0), "animId"))
            "@decorations" -> decorHelper.setDecorations(rv, args.getOrNull(0) as? List<*>)
            "invalidateItemDecorations" -> rv.invalidateItemDecorations()
            "@lm" -> return layoutManagerValue(rv, args.getOrNull(0) as? String ?: "")
            "@rebind" -> adapterOf(rv).rebind(strings(args.getOrNull(0), "rebindItems"))
            "@itemTouch" -> adapterOf(rv).configureTouch(args.getOrNull(0) as? Map<*, *>
                ?: throw NacreTypeError("@itemTouch: expected the settings"))
            "@startTouch" -> {
                val view = objects.getOrNull(1) as? View ?: return "false"
                return adapterOf(rv).startTouch(args.getOrNull(0) == "drag", view).toString()
            }
            "@positionOf" -> {
                val view = objects.getOrNull(0) as? View ?: return "null"
                val holder = adapterOf(rv).holders[view]?.get() ?: return "null"
                val position = holder.absoluteAdapterPosition
                return if (holder.owner === rv && position != RecyclerView.NO_POSITION) position.toString() else "null"
            }
            "@scrollToPosition" -> {
                val position = int(args.getOrNull(0), "position")
                val offset = (args.getOrNull(1) as? Double)?.toInt()
                when (val lm = rv.layoutManager) {
                    is LinearLayoutManager -> if (offset != null) lm.scrollToPositionWithOffset(position, offset) else lm.scrollToPosition(position)
                    is StaggeredGridLayoutManager -> if (offset != null) lm.scrollToPositionWithOffset(position, offset) else lm.scrollToPosition(position)
                    else -> rv.scrollToPosition(position)
                }
            }
            "smoothScrollToPosition" -> rv.smoothScrollToPosition(int(args.getOrNull(0), "position"))
            "scrollBy" -> rv.scrollBy(int(args.getOrNull(0), "dx"), int(args.getOrNull(1), "dy"))
            "smoothScrollBy" -> {
                val duration = (args.getOrNull(2) as? Double)?.toInt() ?: RecyclerView.UNDEFINED_DURATION
                rv.smoothScrollBy(int(args.getOrNull(0), "dx"), int(args.getOrNull(1), "dy"), null, duration)
            }
            "stopScroll" -> rv.stopScroll()
            else -> return null
        }
        return "null"
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        val rv = target as? RecyclerView ?: return NOT_MINE
        if (name != "@viewAt") return NOT_MINE
        val holder = rv.findViewHolderForAdapterPosition(int(args.getOrNull(0), "position")) as? Holder
        // An empty cell (no view given in createview) is a view the runtime filled in itself and is
        // not handed to JS
        return if (holder == null || holder.empty) null else holder.itemView
    }

    // ---- Events ----

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val rv = target as? RecyclerView ?: return false
        val listener = scrollListeners.getOrPut(rv) { ScrollRelay().also(rv::addOnScrollListener) }
        when (type) {
            "scroll" -> listener.scroll = on
            "scrollstatechange" -> listener.state = on
            else -> return false
        }
        return true
    }

    private val scrollListeners = WeakHashMap<RecyclerView, ScrollRelay>()

    // One per list, only sent when someone subscribed. scroll carries how far this scroll moved
    // (dp), deferred to the next turn
    private inner class ScrollRelay : RecyclerView.OnScrollListener() {
        var scroll = false
        var state = false

        override fun onScrolled(recyclerView: RecyclerView, dx: Int, dy: Int) {
            if (!scroll) return
            // Read fresh every time: the activity's density can change (configuration changes do
            // not recreate the activity). The Float is converted as written, so it matches JS's
            // density
            val d = recyclerView.resources.displayMetrics.density.toString().toDouble()
            host.emitter.json(recyclerView, "scroll", "{\"dx\":${dx / d},\"dy\":${dy / d}}", "RecyclerViewScrollEvent")
        }

        override fun onScrollStateChanged(recyclerView: RecyclerView, newState: Int) {
            if (state) host.emitter.plain(recyclerView, "scrollstatechange")
        }
    }

    // ---- Adapter: snapshot, creating cells, filling cells ----

    internal class Holder(view: View, val id: Int, val empty: Boolean) : RecyclerView.ViewHolder(view) {
        // The list that created it (positionOf only recognizes its own cells)
        var owner: RecyclerView? = null
        var boundKey: String? = null
        var boundViewType: String = "default"
    }

    // The marker rebindItems hands to the system: changes carrying it are refilled in the existing
    // cell, without swapping the cell or cross-fading
    private object Rebind

    // A staggered grid's fullSpanViewTypes changed: have the system run every item through
    // onBindViewHolder to change the cells' LayoutParams
    private object FullSpanRefresh

    // ---- Drag to reorder, swipe to delete: the runtime's own ItemTouchHelper.Callback ----

    private class TouchConfig(
        val drag: Int,
        val swipe: Int,
        val dragTypes: Set<String>?,
        val swipeTypes: Set<String>?,
        val longPress: Boolean,
        val itemViewSwipe: Boolean,
        val swipeThreshold: Float,
        val moveThreshold: Float,
    )

    private fun directionMask(v: Any?): Int =
        (v as? List<*>)?.fold(0) { mask, name -> mask or touchDirections.forArgument("direction", name) } ?: 0

    // Java's ItemTouchHelper.Callback has to be subclassed and overridden; a fixed one is written
    // here: whether dragging or swiping is allowed is answered from the settings JS passes; start,
    // every frame, end, position change and swipe-away all dispatch the internal event @itemtouch
    // synchronously to ask JS. For the per-frame one, if JS called preventDefault the default
    // translation is not applied
    private inner class TouchCallback(private val rv: RecyclerView, private val adapter: ItemsAdapter) :
        ItemTouchHelper.Callback() {
        lateinit var config: TouchConfig

        // Cells being dragged or swiped -> "drag" / "swipe": the end event is sent only once (Java
        // calls clearView again on a swiped-away cell when it leaves the screen)
        private val active = HashMap<RecyclerView.ViewHolder, String>()

        // Cells already swiped away (itemdismiss sent): until they leave the screen Java still
        // draws them every frame at the swiped-out position; after dragging ends and clearView was
        // called Java also draws one more frame. *move is not dispatched for these frames; the
        // item's last answer is reused (if it was canceled last time, the default translation stays
        // off)
        private val dismissed = HashSet<RecyclerView.ViewHolder>()
        private val lastPrevented = WeakHashMap<RecyclerView.ViewHolder, Boolean>()

        // Cells whose swipe-away was canceled and that are springing back: the end event is sent
        // only when the animation finishes
        private val restoring = HashSet<RecyclerView.ViewHolder>()

        override fun getMovementFlags(recyclerView: RecyclerView, holder: RecyclerView.ViewHolder): Int {
            val h = holder as? Holder ?: return 0
            if (h.empty) return 0
            val type = adapter.typeName(holder.itemViewType)
            val drag = if (config.dragTypes?.contains(type) != false) config.drag else 0
            val swipe = if (config.swipeTypes?.contains(type) != false) config.swipe else 0
            return makeMovementFlags(drag, swipe)
        }

        override fun isLongPressDragEnabled(): Boolean = config.longPress
        override fun isItemViewSwipeEnabled(): Boolean = config.itemViewSwipe
        override fun getSwipeThreshold(holder: RecyclerView.ViewHolder): Float = config.swipeThreshold
        override fun getMoveThreshold(holder: RecyclerView.ViewHolder): Float = config.moveThreshold

        override fun onSelectedChanged(holder: RecyclerView.ViewHolder?, actionState: Int) {
            super.onSelectedChanged(holder, actionState)
            if (holder == null || actionState == ItemTouchHelper.ACTION_STATE_IDLE) return
            val action = if (actionState == ItemTouchHelper.ACTION_STATE_DRAG) "drag" else "swipe"
            active[holder] = action
            dismissed.remove(holder)
            lastPrevented.remove(holder)
            val key = adapter.keyAt(holder.bindingAdapterPosition)
            emit(holder, "\"phase\":\"start\",\"action\":\"$action\",\"key\":${key?.let(::quote) ?: "null"}", false)
        }

        override fun clearView(recyclerView: RecyclerView, holder: RecyclerView.ViewHolder) {
            super.clearView(recyclerView, holder)
            dismissed.remove(holder)
            if (holder in restoring) return
            end(holder)
        }

        private fun end(holder: RecyclerView.ViewHolder) {
            val action = active.remove(holder) ?: return
            emit(holder, "\"phase\":\"end\",\"action\":\"$action\"", false)
        }

        override fun onChildDraw(c: Canvas, recyclerView: RecyclerView, holder: RecyclerView.ViewHolder, dX: Float, dY: Float,
                                 actionState: Int, isCurrentlyActive: Boolean) {
            val action = if (actionState == ItemTouchHelper.ACTION_STATE_DRAG) "drag" else "swipe"
            val prevented = if (holder in active && holder !in dismissed) {
                val d = recyclerView.resources.displayMetrics.density.toString().toDouble()
                emit(holder, "\"phase\":\"move\",\"action\":\"$action\",\"dx\":${dX / d},\"dy\":${dY / d}," +
                    "\"isActive\":$isCurrentlyActive", true).also { lastPrevented[holder] = it }
            } else {
                lastPrevented[holder] ?: false
            }
            if (!prevented) super.onChildDraw(c, recyclerView, holder, dX, dY, actionState, isCurrentlyActive)
        }

        // Dragged past the neighboring item: JS changes items (or does not), and native compares
        // items to work out the move. It only counts as a position change once it has moved over
        override fun onMove(recyclerView: RecyclerView, source: RecyclerView.ViewHolder, target: RecyclerView.ViewHolder): Boolean {
            val from = source.bindingAdapterPosition
            val to = target.bindingAdapterPosition
            if (from == RecyclerView.NO_POSITION || to == RecyclerView.NO_POSITION) return false
            val key = adapter.keyAt(from) ?: return false
            emit(source, "\"phase\":\"reorder\",\"from\":$from,\"to\":$to,\"key\":${quote(key)}", false)
            return adapter.keyAt(to) == key
        }

        // Swiped away: JS deletes it (or does not). If items still contain it, it springs back
        override fun onSwiped(holder: RecyclerView.ViewHolder, direction: Int) {
            val key = adapter.keyAt(holder.bindingAdapterPosition) ?: return
            val name = touchDirections.name(direction) ?: "start"
            dismissed.add(holder)
            emit(holder, "\"phase\":\"dismiss\",\"key\":${quote(key)},\"direction\":${quote(name)}", false)
            if (adapter.indexOf(key) < 0) return
            // Spring back. Until the cell leaves the screen Java sets it back to the swiped-out
            // position every frame, so first let it clean up this item (the public
            // onChildViewDetachedFromWindow: stops this item's animation and calls clearView to
            // reset translation and elevation), then translate it back from the swiped-out position
            val view = holder.itemView
            val x = view.translationX
            val y = view.translationY
            restoring.add(holder)
            adapter.touchHelper?.onChildViewDetachedFromWindow(view)
            view.translationX = x
            view.translationY = y
            view.animate().translationX(0f).translationY(0f)
                .setDuration(rv.itemAnimator?.removeDuration ?: DEFAULT_SETTLE)
                .withEndAction {
                    restoring.remove(holder)
                    end(holder)
                }
                .start()
        }

        private fun emit(holder: RecyclerView.ViewHolder, fields: String, cancelable: Boolean): Boolean {
            val h = holder as? Holder ?: return false
            return host.emitter.jsonNow(rv, TOUCH, "{\"detail\":{\"holder\":${h.id},$fields}}", "CustomEvent", cancelable)
        }
    }

    private fun adapterOf(rv: RecyclerView): ItemsAdapter =
        rv.adapter as? ItemsAdapter ?: throw NacreTypeError("RecyclerView: the runtime's adapter is missing")

    private inner class ItemsAdapter(private val rv: RecyclerView) : RecyclerView.Adapter<RecyclerView.ViewHolder>() {
        private var keys: List<String> = emptyList()
        private var types: IntArray = IntArray(0)
        private val typeIds = HashMap<String, Int>()
        private val typeNames = ArrayList<String>()

        // Passed while the system is laying out (items written in bindview, rebindItems): handed to
        // the system after this layout pass finishes
        private var pendingItems: Pair<List<String>, List<String>>? = null
        private val pendingRebinds = ArrayList<String>()
        private var flushPosted = false

        // The cell JS handed back during the @createview dispatch
        var provided: View? = null

        // cell view -> the system's cell. Keys are weak references: when the system drops the cell
        // and JS lets go too, the entry goes away. Values are weak references too: a ViewHolder
        // holds its view, so with strong values the keys could never be released
        val holders = WeakHashMap<View, WeakReference<Holder>>()

        override fun getItemCount(): Int = keys.size
        override fun getItemViewType(position: Int): Int = types[position]

        private fun typeId(name: String): Int = typeIds.getOrPut(name) { typeNames.add(name); typeNames.size - 1 }

        // The viewType name of an item (asked during layout: how many spans in a grid, whether it
        // spans the staggered grid)
        fun typeNameAt(position: Int): String = types.getOrNull(position)?.let { typeNames[it] } ?: "default"

        fun typeName(viewType: Int): String = typeNames.getOrElse(viewType) { "default" }
        fun keyAt(position: Int): String? = keys.getOrNull(position)
        fun indexOf(key: String): Int = keys.indexOf(key)

        // ---- Drag to reorder, swipe to delete ----

        private var touch: TouchCallback? = null
        var touchHelper: ItemTouchHelper? = null
            private set

        // If both directions are empty, remove it (Java's attachToRecyclerView(null)); otherwise
        // install it, or replace it with the new settings
        fun configureTouch(spec: Map<*, *>) {
            val config = TouchConfig(
                drag = directionMask(spec["drag"]),
                swipe = directionMask(spec["swipe"]),
                dragTypes = (spec["dragTypes"] as? List<*>)?.map { it.toString() }?.toSet(),
                swipeTypes = (spec["swipeTypes"] as? List<*>)?.map { it.toString() }?.toSet(),
                longPress = spec["longPress"] == true,
                itemViewSwipe = spec["itemViewSwipe"] == true,
                swipeThreshold = (spec["swipeThreshold"] as? Double)?.toFloat() ?: 0.5f,
                moveThreshold = (spec["moveThreshold"] as? Double)?.toFloat() ?: 0.5f,
            )
            if (config.drag == 0 && config.swipe == 0) {
                touchHelper?.attachToRecyclerView(null)
                touchHelper = null
                touch = null
                return
            }
            val callback = touch ?: TouchCallback(rv, this).also { cb ->
                touch = cb
                touchHelper = ItemTouchHelper(cb).also { it.attachToRecyclerView(rv) }
            }
            callback.config = config
        }

        // Only cells on screen can start: Java requires it to be a subview of the list
        fun startTouch(drag: Boolean, view: View): Boolean {
            val helper = touchHelper ?: return false
            if (view.parent !== rv) return false
            val holder = rv.getChildViewHolder(view)
            if (drag) helper.startDrag(holder) else helper.startSwipe(holder)
            return true
        }

        fun submit(newKeys: List<String>, newTypes: List<String>) {
            if (rv.isComputingLayout) {
                pendingItems = newKeys to newTypes
                postFlush()
                return
            }
            pendingItems = null
            val oldKeys = keys
            val oldTypes = types
            val nextTypes = IntArray(newTypes.size) { typeId(newTypes[it]) }
            val diff = DiffUtil.calculateDiff(object : DiffUtil.Callback() {
                override fun getOldListSize() = oldKeys.size
                override fun getNewListSize() = newKeys.size
                override fun areItemsTheSame(o: Int, n: Int) = oldKeys[o] == newKeys[n]
                // Only JS knows the contents: same id and same type count as unchanged (use
                // rebindItems when they change)
                override fun areContentsTheSame(o: Int, n: Int) = oldTypes[o] == nextTypes[n]
            }, true)
            keys = newKeys
            types = nextTypes
            diff.dispatchUpdatesTo(this)
        }

        fun rebind(which: List<String>) {
            if (rv.isComputingLayout || pendingItems != null) {
                pendingRebinds.addAll(which)
                postFlush()
                return
            }
            val index = HashMap<String, Int>(keys.size * 2)
            keys.forEachIndexed { i, k -> index[k] = i }
            for (k in which) index[k]?.let { notifyItemChanged(it, Rebind) }
        }

        private fun postFlush() {
            if (flushPosted) return
            flushPosted = true
            main.post {
                flushPosted = false
                pendingItems?.let { (k, t) -> submit(k, t) }
                if (pendingItems == null && pendingRebinds.isNotEmpty()) {
                    val which = ArrayList(pendingRebinds)
                    pendingRebinds.clear()
                    rebind(which)
                }
            }
        }

        override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): RecyclerView.ViewHolder {
            val id = nextHolder++
            provided = null
            host.emitter.jsonNow(rv, CREATE, "{\"detail\":{\"holder\":$id,\"viewType\":${quote(typeNames[viewType])}}}",
                                 "CustomEvent", false)
            val view = provided
            provided = null
            val holder = if (view != null && view.parent == null) {
                Holder(view, id, false)
            } else {
                // No view given: fill in an empty one; this item is empty (JS logged a warning)
                Holder(View(parent.context).apply { layoutParams = RecyclerView.LayoutParams(0, 0) }, id, true)
            }
            holder.owner = rv
            holders[holder.itemView] = WeakReference(holder)
            return holder
        }

        override fun onBindViewHolder(holder: RecyclerView.ViewHolder, position: Int) =
            onBindViewHolder(holder, position, mutableListOf())

        override fun onBindViewHolder(holder: RecyclerView.ViewHolder, position: Int, payloads: MutableList<Any>) {
            val h = holder as Holder
            fitFullSpan(rv, h, typeNameAt(position))
            // Only the staggered grid's fullSpanViewTypes changed: fixing the LayoutParams above is
            // enough; JS does not need to refill
            if (payloads.isNotEmpty() && payloads.all { it === FullSpanRefresh }) return
            if (h.empty) return
            val key = keys[position]
            val viewType = typeNames[types[position]]
            h.boundKey = key
            h.boundViewType = viewType
            host.emitter.jsonNow(rv, BIND, "{\"detail\":{\"holder\":${h.id},\"position\":$position," +
                "\"key\":${quote(key)},\"viewType\":${quote(viewType)}}}", "CustomEvent", false)
        }

        // The cell has transient state such as an animation; the system cannot put it back in the
        // recycled view pool and has to drop it
        override fun onFailedToRecycleView(holder: RecyclerView.ViewHolder): Boolean {
            released(rv, holder)
            return false
        }
    }

    // The recycled view pool is full and the system drops the extra cells: tell JS to let go
    // (deferred to the next turn)
    private inner class Pool(private val rv: RecyclerView) : RecyclerView.RecycledViewPool() {
        override fun putRecycledView(scrap: RecyclerView.ViewHolder) {
            val type = scrap.itemViewType
            val before = getRecycledViewCount(type)
            super.putRecycledView(scrap)
            if (getRecycledViewCount(type) == before) released(rv, scrap)
        }
    }

    private fun released(rv: RecyclerView, holder: RecyclerView.ViewHolder) {
        val h = holder as? Holder ?: return
        if (h.empty) return
        host.emitter.json(rv, RELEASE, "{\"detail\":{\"holder\":${h.id}}}", "CustomEvent")
    }

    // ---- view.layout of a cell ----

    // A system cell's LayoutParams record its ViewHolder, so they cannot be replaced, only modified
    // in place. One not yet handed to the system (in createview) first gets a RecyclerView one,
    // which the system converts to the kind its layout manager wants when it takes it (width,
    // height and margins are carried over as they are)
    private fun cellLayout(rv: RecyclerView, cell: View, spec: Map<*, *>?) {
        val defaults = rv.layoutManager?.generateDefaultLayoutParams()
        val width = size(spec?.get("width")) ?: defaults?.width ?: ViewGroup.LayoutParams.WRAP_CONTENT
        val height = size(spec?.get("height")) ?: defaults?.height ?: ViewGroup.LayoutParams.WRAP_CONTENT
        val margin = (spec?.get("margin") as? List<*>)?.map { (it as? Double)?.toInt() ?: 0 } ?: listOf(0, 0, 0, 0)
        val params = cell.layoutParams as? RecyclerView.LayoutParams ?: RecyclerView.LayoutParams(width, height)
        params.width = width
        params.height = height
        params.marginStart = margin.getOrElse(0) { 0 }
        params.topMargin = margin.getOrElse(1) { 0 }
        params.marginEnd = margin.getOrElse(2) { 0 }
        params.bottomMargin = margin.getOrElse(3) { 0 }
        cell.layoutParams = params
    }

    private fun size(value: Any?): Int? = when (value) {
        is Double -> value.toInt()
        "matchParent" -> ViewGroup.LayoutParams.MATCH_PARENT
        "wrapContent" -> ViewGroup.LayoutParams.WRAP_CONTENT
        else -> null
    }

    // ---- Layout managers ----

    // native layout manager -> id on the JS side
    private val layoutManagerTokens = WeakHashMap<RecyclerView.LayoutManager, Int>()

    private fun setLayoutManager(rv: RecyclerView, spec: Map<*, *>?) {
        if (spec == null) {
            rv.layoutManager = null
            return
        }
        val kind = spec["kind"] as? String ?: throw NacreTypeError("layoutManager: missing kind")
        val token = int(spec["token"], "token")
        val vertical = spec["orientation"] != "horizontal"
        val orientation = if (vertical) RecyclerView.VERTICAL else RecyclerView.HORIZONTAL
        val reverse = spec["reverseLayout"] == true
        val current = rv.layoutManager
        val same = current != null && layoutManagerTokens[current] == token
        when (kind) {
            "linear", "grid" -> {
                val lm = if (same && current is LinearLayoutManager) {
                    current
                } else if (kind == "grid") {
                    GridLayoutManager(rv.context, int(spec["spanCount"], "spanCount"), orientation, reverse)
                } else {
                    LinearLayoutManager(rv.context, orientation, reverse)
                }
                lm.orientation = orientation
                lm.reverseLayout = reverse
                val stackFromEnd = spec["stackFromEnd"] == true
                if (lm is GridLayoutManager && stackFromEnd) {
                    throw NacreTypeError("GridLayoutManager does not support stackFromEnd; use reverseLayout instead")
                }
                lm.stackFromEnd = stackFromEnd
                lm.initialPrefetchItemCount = int(spec["initialPrefetchItemCount"], "initialPrefetchItemCount")
                lm.recycleChildrenOnDetach = spec["recycleChildrenOnDetach"] == true
                lm.isSmoothScrollbarEnabled = spec["smoothScrollbarEnabled"] == true
                if (lm is GridLayoutManager) {
                    lm.spanCount = int(spec["spanCount"], "spanCount")
                    val sizes = (spec["spanSizes"] as? Map<*, *>)?.entries?.associate { (k, v) -> k.toString() to int(v, "spanSizes") }
                        ?: emptyMap()
                    val lookup = lm.spanSizeLookup as? TypeSpanSizes ?: TypeSpanSizes(rv, lm).also { lm.spanSizeLookup = it }
                    if (lookup.sizes != sizes) {
                        lookup.sizes = sizes
                        lookup.invalidateSpanIndexCache()
                        lm.requestLayout()
                    }
                }
                install(rv, lm, token)
            }
            "staggered" -> {
                val spanCount = int(spec["spanCount"], "spanCount")
                val lm = if (same && current is StaggeredGridLayoutManager) current
                         else StaggeredGridLayoutManager(spanCount, orientation)
                lm.spanCount = spanCount
                lm.orientation = orientation
                lm.reverseLayout = reverse
                lm.gapStrategy = gapStrategies.forArgument("gapStrategy", spec["gapStrategy"])
                val full = strings(spec["fullSpanViewTypes"] ?: emptyList<String>(), "fullSpanViewTypes").toSet()
                val changed = fullSpans[lm] != full
                fullSpans[lm] = full
                install(rv, lm, token)
                // Newly built layout managers need nothing: when the layout manager is replaced,
                // the system runs every item through onBindViewHolder again
                if (same && changed) refreshFullSpans(rv, lm)
            }
            else -> throw NacreTypeError("layoutManager: unknown kind $kind")
        }
    }

    // How many spans each kind of cell takes in a grid (Java's SpanSizeLookup). Values larger than
    // spanCount count as a full row (Java would throw)
    private inner class TypeSpanSizes(private val rv: RecyclerView, private val lm: GridLayoutManager) :
        GridLayoutManager.SpanSizeLookup() {
        var sizes: Map<String, Int> = emptyMap()
        override fun getSpanSize(position: Int): Int =
            (sizes[adapterOf(rv).typeNameAt(position)] ?: 1).coerceIn(1, lm.spanCount)
    }

    // staggered grid -> the kinds that span all columns. The values do not reference the keys, so
    // the keys can be released
    private val fullSpans = WeakHashMap<StaggeredGridLayoutManager, Set<String>>()

    // The staggered grid lays out by the cell's LayoutParams.isFullSpan, and needs to read it
    // before the system hands it the cell. The step where the system replaces LayoutParams comes
    // after onBindViewHolder, so in onBindViewHolder they are first replaced with the staggered
    // grid kind and isFullSpan is set: the replaced LayoutParams do not have a ViewHolder yet, and
    // the system records it next
    private fun fitFullSpan(rv: RecyclerView, holder: Holder, viewType: String) {
        val lm = rv.layoutManager as? StaggeredGridLayoutManager ?: return
        val view = holder.itemView
        val current = view.layoutParams
        val full = viewType in (fullSpans[lm] ?: emptySet())
        val params = current as? StaggeredGridLayoutManager.LayoutParams
            ?: lm.generateLayoutParams(current ?: lm.generateDefaultLayoutParams()) as StaggeredGridLayoutManager.LayoutParams
        if (params === current && params.isFullSpan == full) return
        params.isFullSpan = full
        if (params === current) view.requestLayout() else view.layoutParams = params
    }

    private fun refreshFullSpans(rv: RecyclerView, lm: StaggeredGridLayoutManager) {
        if (rv.isComputingLayout) {
            main.post { refreshFullSpans(rv, lm) }
            return
        }
        val adapter = adapterOf(rv)
        adapter.notifyItemRangeChanged(0, adapter.itemCount, FullSpanRefresh)
        lm.invalidateSpanAssignments()
    }

    // ---- How it stops ----

    // The SnapHelper currently installed is the list's onFlingListener (Java's attachToRecyclerView
    // installs it there); it is not recorded separately
    private fun setSnap(rv: RecyclerView, mode: Int) {
        val current = rv.onFlingListener as? SnapHelper
        val currentMode = when (current) {
            is PagerSnapHelper -> SNAP_PAGE
            is LinearSnapHelper -> SNAP_CENTER
            else -> SNAP_NONE
        }
        if (currentMode == mode) return
        current?.attachToRecyclerView(null)
        when (mode) {
            SNAP_CENTER -> LinearSnapHelper().attachToRecyclerView(rv)
            SNAP_PAGE -> PagerSnapHelper().attachToRecyclerView(rv)
        }
    }

    private fun install(rv: RecyclerView, lm: RecyclerView.LayoutManager, token: Int) {
        layoutManagerTokens[lm] = token
        if (rv.layoutManager !== lm) rv.layoutManager = lm
    }

    // Layout values: a missing position (-1 in Java) becomes null
    private fun layoutManagerValue(rv: RecyclerView, name: String): String {
        val position = { p: Int -> if (p == RecyclerView.NO_POSITION) "null" else p.toString() }
        val positions = { a: IntArray -> a.joinToString(",", "[", "]") { position(it) } }
        return when (val lm = rv.layoutManager) {
            is LinearLayoutManager -> when (name) {
                "firstVisibleItemPosition" -> position(lm.findFirstVisibleItemPosition())
                "lastVisibleItemPosition" -> position(lm.findLastVisibleItemPosition())
                "firstCompletelyVisibleItemPosition" -> position(lm.findFirstCompletelyVisibleItemPosition())
                "lastCompletelyVisibleItemPosition" -> position(lm.findLastCompletelyVisibleItemPosition())
                else -> "null"
            }
            is StaggeredGridLayoutManager -> when (name) {
                "firstVisibleItemPositions" -> positions(lm.findFirstVisibleItemPositions(null))
                "lastVisibleItemPositions" -> positions(lm.findLastVisibleItemPositions(null))
                "firstCompletelyVisibleItemPositions" -> positions(lm.findFirstCompletelyVisibleItemPositions(null))
                "lastCompletelyVisibleItemPositions" -> positions(lm.findLastCompletelyVisibleItemPositions(null))
                "invalidateSpanAssignments" -> { lm.invalidateSpanAssignments(); "null" }
                else -> "null"
            }
            else -> "null"
        }
    }

    // ---- Helpers for ListDecorHelper and ListAnimatorHelper ----

    internal fun viewTypeAt(rv: RecyclerView, position: Int): String = adapterOf(rv).typeNameAt(position)

    internal fun holderOf(rv: RecyclerView, view: View): RecyclerView.ViewHolder? =
        adapterOf(rv).holders[view]?.get()?.takeIf { it.owner === rv }

    internal fun asHolder(holder: RecyclerView.ViewHolder): Holder? = holder as? Holder

    internal fun intArg(v: Any?, what: String): Int = int(v, what)

    internal fun longArg(v: Any?, what: String): Long = long(v, what)

    internal fun colorArg(v: Any?, what: String): Int {
        val d = v as? Double ?: throw NacreTypeError("$what must be a color")
        if (d < 0 || d > 0xFFFFFFFFL.toDouble() || d != Math.floor(d)) throw NacreTypeError("$what must be a color")
        return d.toLong().toInt()
    }

    internal fun dividerOrientationArg(v: Any?): Int = dividerOrientations.forArgument("orientation", v)

    internal fun quoteString(s: String): String = quote(s)

    // ---- Value conversion (JS has already converted types per Web IDL; this side only validates)
    // ----

    private fun int(v: Any?, what: String): Int =
        (v as? Double)?.toInt() ?: throw NacreTypeError("$what must be a number")

    private fun long(v: Any?, what: String): Long =
        (v as? Double)?.let { Math.round(it) } ?: throw NacreTypeError("$what must be a number")

    private fun strings(v: Any?, what: String): List<String> =
        (v as? List<*>)?.map { it as? String ?: throw NacreTypeError("$what: expected strings") }
            ?: throw NacreTypeError("$what: expected a list")

    private fun quote(s: String): String {
        val b = StringBuilder(s.length + 2).append('"')
        for (c in s) {
            when {
                c == '"' -> b.append("\\\"")
                c == '\\' -> b.append("\\\\")
                c < ' ' -> b.append(String.format("\\u%04x", c.code))
                else -> b.append(c)
            }
        }
        return b.append('"').toString()
    }

    private companion object {
        const val CREATE = "@createview"
        const val BIND = "@bindview"
        const val RELEASE = "@cellrelease"
        const val TOUCH = "@itemtouch"
        // Duration of the spring-back animation: when the list has no add/remove animation, Java's
        // default for swiping is used (DEFAULT_SWIPE_ANIMATION_DURATION)
        const val DEFAULT_SETTLE = 250L
        const val SNAP_NONE = 0
        const val SNAP_CENTER = 1
        const val SNAP_PAGE = 2
    }
}
