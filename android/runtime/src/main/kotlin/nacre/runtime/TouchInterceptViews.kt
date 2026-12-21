// ViewGroup subclasses and touch interception hook: LinearLayout, FrameLayout and ConstraintLayout
// delegate onInterceptTouchEvent to TouchDomain only when touchIntercept is not 'none' or a JS
// 'touchintercept' listener is attached.
package nacre.runtime

import android.content.Context
import android.view.MotionEvent
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import androidx.constraintlayout.widget.ConstraintLayout
import java.util.WeakHashMap

internal fun interface TouchInterceptHandler {
    fun onIntercept(group: ViewGroup, ev: MotionEvent, superIntercept: Boolean): Boolean
}

internal object TouchInterceptHook {
    private val handlers = WeakHashMap<ViewGroup, TouchInterceptHandler>()

    fun set(group: ViewGroup, handler: TouchInterceptHandler?) {
        if (handler == null) handlers.remove(group) else handlers[group] = handler
    }

    fun shouldIntercept(group: ViewGroup, ev: MotionEvent, superIntercept: Boolean): Boolean =
        handlers[group]?.onIntercept(group, ev, superIntercept) ?: superIntercept
}

internal class NacreLinearLayout(context: Context) : LinearLayout(context) {
    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean =
        TouchInterceptHook.shouldIntercept(this, ev, super.onInterceptTouchEvent(ev))
}

internal class NacreFrameLayout(context: Context) : FrameLayout(context) {
    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean =
        TouchInterceptHook.shouldIntercept(this, ev, super.onInterceptTouchEvent(ev))
}

internal class NacreConstraintLayout(context: Context) : ConstraintLayout(context) {
    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean =
        TouchInterceptHook.shouldIntercept(this, ev, super.onInterceptTouchEvent(ev))
}
