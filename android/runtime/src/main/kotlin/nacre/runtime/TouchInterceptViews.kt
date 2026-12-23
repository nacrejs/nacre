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

internal fun interface TouchInterceptHandler {
    fun onIntercept(group: ViewGroup, ev: MotionEvent, superIntercept: Boolean): Boolean
}

internal interface TouchInterceptable {
    var touchInterceptHandler: TouchInterceptHandler?
}

internal class NacreLinearLayout(context: Context) : LinearLayout(context), TouchInterceptable {
    override var touchInterceptHandler: TouchInterceptHandler? = null

    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean {
        val superIntercept = super.onInterceptTouchEvent(ev)
        return touchInterceptHandler?.onIntercept(this, ev, superIntercept) ?: superIntercept
    }
}

internal class NacreFrameLayout(context: Context) : FrameLayout(context), TouchInterceptable {
    override var touchInterceptHandler: TouchInterceptHandler? = null

    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean {
        val superIntercept = super.onInterceptTouchEvent(ev)
        return touchInterceptHandler?.onIntercept(this, ev, superIntercept) ?: superIntercept
    }
}

internal class NacreConstraintLayout(context: Context) : ConstraintLayout(context), TouchInterceptable {
    override var touchInterceptHandler: TouchInterceptHandler? = null

    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean {
        val superIntercept = super.onInterceptTouchEvent(ev)
        return touchInterceptHandler?.onIntercept(this, ev, superIntercept) ?: superIntercept
    }
}
