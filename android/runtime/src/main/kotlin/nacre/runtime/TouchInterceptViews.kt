// Touch interception mode, callback interface, and host container subclasses.
package nacre.runtime

import android.content.Context
import android.view.MotionEvent
import android.view.ViewConfiguration
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.ScrollView
import kotlin.math.abs

internal enum class TouchInterceptMode(val wireName: String) {
    NONE("none"),
    ALWAYS("always"),
    VERTICAL("vertical"),
    HORIZONTAL("horizontal"),
    DRAG("drag");

    companion object {
        fun fromName(name: String): TouchInterceptMode? = values().firstOrNull { it.wireName == name }
        fun expected(): String = values().joinToString(" / ") { it.wireName }
    }
}

internal fun interface TouchInterceptHandler {
    fun shouldIntercept(ev: MotionEvent?, superIntercept: Boolean, action: Int): Boolean
}

internal interface TouchInterceptable {
    var touchInterceptMode: TouchInterceptMode
    var touchInterceptHandler: TouchInterceptHandler?
}

internal fun evaluateTouchIntercept(
    holder: TouchInterceptable,
    superIntercept: Boolean,
    downX: Float,
    downY: Float,
    x: Float,
    y: Float,
    slop: Float,
    ev: MotionEvent? = null,
): Boolean {
    return when (holder.touchInterceptMode) {
        TouchInterceptMode.NONE -> superIntercept
        TouchInterceptMode.ALWAYS -> true
        TouchInterceptMode.VERTICAL -> {
            val dx = abs(x - downX)
            val dy = abs(y - downY)
            superIntercept || (dy > slop && dy > dx)
        }
        TouchInterceptMode.HORIZONTAL -> {
            val dx = abs(x - downX)
            val dy = abs(y - downY)
            superIntercept || (dx > slop && dx > dy)
        }
        TouchInterceptMode.DRAG -> {
            val handler = holder.touchInterceptHandler
            if (handler != null) {
                handler.shouldIntercept(ev, superIntercept, ev?.actionMasked ?: MotionEvent.ACTION_MOVE)
            } else {
                superIntercept
            }
        }
    }
}

internal class NacreLinearLayout(context: Context) : LinearLayout(context), TouchInterceptable {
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

internal class NacreFrameLayout(context: Context) : FrameLayout(context), TouchInterceptable {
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

internal class NacreScrollView(context: Context) : ScrollView(context), TouchInterceptable {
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

internal class NacreHorizontalScrollView(context: Context) : HorizontalScrollView(context), TouchInterceptable {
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
