// Host ConstraintLayout / RecyclerView subclasses (TouchInterceptable) and synchronous RecyclerAdapter bridge.
package nacre.runtime

import android.content.Context
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import androidx.constraintlayout.widget.ConstraintLayout
import androidx.recyclerview.widget.RecyclerView

internal class NacreConstraintLayout(context: Context) : ConstraintLayout(context), TouchInterceptable {
    override var touchInterceptMode: TouchInterceptMode = TouchInterceptMode.NONE
    override var touchInterceptHandler: TouchInterceptHandler? = null

    private var downX = 0f
    private var downY = 0f
    private val touchSlop by lazy { ViewConfiguration.get(context).scaledTouchSlop.toFloat() }

    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean {
        if (ev.actionMasked == MotionEvent.ACTION_DOWN) {
            downX = ev.x
            downY = ev.y
        }
        val superIntercept = super.onInterceptTouchEvent(ev)
        return evaluateTouchIntercept(this, superIntercept, downX, downY, ev.x, ev.y, touchSlop, ev)
    }
}

internal class NacreRecyclerView(context: Context) : RecyclerView(context), TouchInterceptable {
    override var touchInterceptMode: TouchInterceptMode = TouchInterceptMode.NONE
    override var touchInterceptHandler: TouchInterceptHandler? = null

    private var downX = 0f
    private var downY = 0f
    private val touchSlop by lazy { ViewConfiguration.get(context).scaledTouchSlop.toFloat() }

    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean {
        if (ev.actionMasked == MotionEvent.ACTION_DOWN) {
            downX = ev.x
            downY = ev.y
        }
        val superIntercept = super.onInterceptTouchEvent(ev)
        return evaluateTouchIntercept(this, superIntercept, downX, downY, ev.x, ev.y, touchSlop, ev)
    }
}

internal class NacreRecyclerAdapter(
    private val onCreateRequest: (slotId: Int, viewType: Int) -> Unit,
    private val onBindRequest: (viewKey: Int, position: Int) -> Unit,
    private val onRecycleRequest: ((viewKey: Int) -> Unit)? = null,
    private val onViewTypeRequest: ((position: Int) -> Int)? = null,
    private val onItemIdRequest: ((position: Int) -> Long)? = null,
    private val onDispose: () -> Unit = {},
) : RecyclerView.Adapter<NacreRecyclerAdapter.Holder>() {

    internal class Holder(itemView: View, val viewKey: Int) : RecyclerView.ViewHolder(itemView)

    private var count: Int = 0
    private var nextSlotId: Int = 1
    private val pendingViews = HashMap<Int, Pair<View, Int>>()
    private var disposed: Boolean = false

    fun updateItemCount(newCount: Int) {
        count = newCount.coerceAtLeast(0)
    }

    fun deliverCreatedView(slotId: Int, view: View, viewKey: Int) {
        pendingViews[slotId] = view to viewKey
    }

    override fun getItemCount(): Int = if (disposed) 0 else count

    override fun getItemViewType(position: Int): Int {
        if (disposed) return 0
        return onViewTypeRequest?.invoke(position) ?: 0
    }

    override fun getItemId(position: Int): Long {
        if (disposed) return RecyclerView.NO_ID
        return onItemIdRequest?.invoke(position) ?: RecyclerView.NO_ID
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): Holder =
        createHolder(viewType)

    internal fun createHolderForTest(viewType: Int): Holder = createHolder(viewType)

    private fun createHolder(viewType: Int): Holder {
        val slotId = nextSlotId++
        onCreateRequest(slotId, viewType)
        val delivered = pendingViews.remove(slotId)
            ?: throw IllegalStateException("RecyclerAdapter.onCreateView did not synchronously deliver a View")
        return Holder(delivered.first, delivered.second)
    }

    override fun onBindViewHolder(holder: Holder, position: Int) {
        if (disposed) return
        onBindRequest(holder.viewKey, position)
    }

    override fun onViewRecycled(holder: Holder) {
        if (disposed) return
        onRecycleRequest?.invoke(holder.viewKey)
    }

    fun dispose() {
        if (disposed) return
        disposed = true
        count = 0
        pendingViews.clear()
        onDispose()
    }
}
