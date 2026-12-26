// ViewGroup and scrolling containers with touch interception hook: LinearLayout, FrameLayout,
// ConstraintLayout, ScrollView, HorizontalScrollView, and RecyclerView delegate
// onInterceptTouchEvent to TouchDomain only when touchIntercept is not 'none' or a JS
// 'touchintercept' listener is attached.
package nacre.runtime

import android.content.Context
import android.view.MotionEvent
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.ScrollView
import androidx.constraintlayout.widget.ConstraintLayout
import androidx.recyclerview.widget.RecyclerView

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

internal class NacreScrollView(context: Context) : ScrollView(context, null, 0), TouchInterceptable {
    override var touchInterceptHandler: TouchInterceptHandler? = null

    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean {
        val superIntercept = super.onInterceptTouchEvent(ev)
        return touchInterceptHandler?.onIntercept(this, ev, superIntercept) ?: superIntercept
    }
}

internal class NacreHorizontalScrollView(context: Context) : HorizontalScrollView(context, null, 0), TouchInterceptable {
    override var touchInterceptHandler: TouchInterceptHandler? = null

    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean {
        val superIntercept = super.onInterceptTouchEvent(ev)
        return touchInterceptHandler?.onIntercept(this, ev, superIntercept) ?: superIntercept
    }
}

internal class NacreRecyclerView(context: Context) : RecyclerView(context, null, 0), TouchInterceptable {
    override var touchInterceptHandler: TouchInterceptHandler? = null

    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean {
        val superIntercept = super.onInterceptTouchEvent(ev)
        return touchInterceptHandler?.onIntercept(this, ev, superIntercept) ?: superIntercept
    }
}
