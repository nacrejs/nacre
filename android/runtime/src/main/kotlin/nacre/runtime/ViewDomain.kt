// The basic classes: Activity, View, ViewGroup, LinearLayout, TextView, plus a few internal
// operations on the view tree on the native side. The JS side is in builtin/parts/10-view.js and
// 21-application.js.
//
// The tree is kept in JS: when a view is attached to an activity,
// JS builds the native objects from its own tree, sets the state and arranges the subviews. Members
// here starting with @ are only for 10-view.js, not API: @setChildren (makes the native subviews
// exactly this list), @detach (removes it from its native parent),
// @setContent (the activity's content), @padding (padding, pixels), @metrics / @metricschange (the
//   activity's density and system font size),
// @whenLaidOut / @laidout (state that can only be set after layout: wait until this view's next
//   layout pass finishes).
package nacre.runtime

import android.app.Activity
import android.content.Context
import android.content.res.Configuration
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.core.util.Consumer
import org.json.JSONObject
import java.util.WeakHashMap

internal class ViewDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Activity::class.java to "Activity",
        View::class.java to "View",
        ViewGroup::class.java to "ViewGroup",
        LinearLayout::class.java to "LinearLayout",
        TextView::class.java to "TextView",
    )

    private val orientations = EnumTable(
        "horizontal" to LinearLayout.HORIZONTAL,
        "vertical" to LinearLayout.VERTICAL,
    )

    override val enums: Map<String, EnumTable<*>> = mapOf("orientation" to orientations)

    // Created by 10-view.js on attach: the first object among the arguments is the activity it is
    // attached to
    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? {
        val context = objects.getOrNull(0) as? Context
            ?: throw NacreTypeError("new $className: argument 1 must be a Context")
        return when (className) {
            "View" -> View(context)
            "LinearLayout" -> NacreLinearLayout(context)
            // No system default style (defStyleAttr = 0). The theme's textAppearance still provides
            // a font size and color: the color is a set of state-dependent colors (lighter when
            // disabled), fixed to its normal one, so all defaults are constants
            "TextView" -> TextView(context, null, 0).apply { setTextColor(currentTextColor) }
            // Activity is created by the system and ViewGroup is abstract; the JS side already
            // blocks these, this is a second guard
            else -> throw NacreTypeError("Illegal constructor: $className cannot be constructed")
        }
    }

    override fun read(target: Any, name: String): String? = when {
        target is TextView && name == "text" -> JSONObject.quote(target.text.toString())
        target is Activity && name == "@metrics" -> metricsJson(target)
        else -> null
    }

    override fun write(target: Any, name: String, value: Any?): Boolean = when {
        target is TextView && name == "text" -> {
            // JS has already converted it to a string per Web IDL; this side only validates
            target.text = value as? String ?: throw NacreTypeError("text must be a string")
            true
        }
        target is LinearLayout && name == "orientation" -> {
            target.orientation = orientations.forProperty("orientation", value)
            true
        }
        else -> false
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        when {
            target is Activity && name == "@setContent" -> setContent(target, objects.getOrNull(0) as View?)
            target is ViewGroup && name == "@setChildren" -> setChildren(target, objects.map {
                it as? View ?: throw NacreTypeError("@setChildren: every child must be a View")
            })
            target is View && name == "@detach" -> (target.parent as? ViewGroup)?.removeView(target)
            target is View && name == "@whenLaidOut" -> return whenLaidOut(target, args.getOrNull(0) == true).toString()
            target is View && name == "@padding" -> {
                // JS has already converted dp to integer pixels: start, top, end, bottom
                val px = args.map { (it as? Double)?.toInt() }
                if (px.size != 4 || px.any { it == null }) throw NacreTypeError("@padding: expected 4 numbers")
                target.setPaddingRelative(px[0]!!, px[1]!!, px[2]!!, px[3]!!)
            }
            else -> return null
        }
        return "null"
    }

    // Makes the native subviews exactly the children list. Positions that already match are left
    // alone; for those that do not, the child is first removed from its previous parent (possibly
    // this one, possibly another) and then inserted at this position; finally the extra ones are
    // removed
    private fun setChildren(group: ViewGroup, children: List<View>) {
        for ((i, child) in children.withIndex()) {
            if (i < group.childCount && group.getChildAt(i) === child) continue
            (child.parent as? ViewGroup)?.removeView(child)
            group.addView(child, i)
        }
        while (group.childCount > children.size) group.removeViewAt(group.childCount - 1)
    }

    // The activity's content: only this one view goes into the FrameLayout the system uses for
    // content; null clears it
    private fun setContent(activity: Activity, view: View?) {
        val content = activity.findViewById<ViewGroup>(android.R.id.content)
        if (view == null) {
            content.removeAllViews()
            return
        }
        if (view.parent === content && content.childCount == 1) return
        (view.parent as? ViewGroup)?.removeView(view)
        activity.setContentView(view)
    }

    // ---- State that can only be set after layout (afterLayout in 10-view.js) ----
    //
    // If it has been laid out and is not waiting for layout, returns true (JS sets it on the spot).
    // Otherwise @laidout is dispatched synchronously when its next layout pass finishes (sent only
    // once: still inside that layout pass, before drawing, so what JS sets makes this frame), and
    // returns false. force: does not check, waits for the next pass directly, and requests a layout
    // so that there is always a next pass (used on attach and when the density changes: a view put
    // back into the same activity at the same size may not be laid out again by the system)
    private val layoutWaits = WeakHashMap<View, View.OnLayoutChangeListener>()

    private fun whenLaidOut(view: View, force: Boolean): Boolean {
        if (!force && view.isLaidOut && !view.isLayoutRequested) return true
        if (!layoutWaits.containsKey(view)) {
            val listener = object : View.OnLayoutChangeListener {
                override fun onLayoutChange(v: View, left: Int, top: Int, right: Int, bottom: Int,
                                            oldLeft: Int, oldTop: Int, oldRight: Int, oldBottom: Int) {
                    v.removeOnLayoutChangeListener(this)
                    layoutWaits.remove(v)
                    host.emitter.plainNow(v, LAID_OUT_EVENT)
                }
            }
            layoutWaits[view] = listener
            view.addOnLayoutChangeListener(listener)
        }
        if (force) view.requestLayout()
        return false
    }

    private fun metricsJson(activity: Activity): String = JSONObject()
        // Converting a Float straight to Double brings a tail; convert it the way it is written
        .put("density", activity.resources.displayMetrics.density.toString().toDouble())
        .put("fontScale", activity.resources.configuration.fontScale.toString().toDouble())
        .toString()

    // click: the callback is only installed when someone subscribes, and removed when the last
    // listener is removed.
    // @metricschange: the activity's density or the system font size changed; JS is told on the
    //   spot (view lengths must be reset before the next layout)
    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (target is Activity && type == METRICS_EVENT) {
            subscribeMetrics(target, on)
            return true
        }
        val view = target as? View ?: return false
        if (type != "click") return false
        if (on) {
            clickableBefore[view] = view.isClickable
            // The callback receives the View itself, not an id: the id is issued when it is handed
            // to the runtime
            view.setOnClickListener { host.emitter.plain(it, "click") }
        } else {
            view.setOnClickListener(null)
            // setOnClickListener also makes the view clickable; restore it when removing
            clickableBefore.remove(view)?.let { view.isClickable = it }
        }
        return true
    }

    // Weak references: when a view with a listener is dropped (the JS object was collected without
    // unsubscribing), the entry in the table goes away too, without keeping the view and the
    // activity alive
    private val clickableBefore = WeakHashMap<View, Boolean>()

    // ---- The activity's density and system font size ----

    private class MetricsWatch(val listener: Consumer<Configuration>, var density: Float, var fontScale: Float)
    private val metricsWatches = WeakHashMap<Activity, MetricsWatch>()

    private fun subscribeMetrics(activity: Activity, on: Boolean) {
        val owner = activity as? ComponentActivity
            ?: throw NacreTypeError("the host activity must extend androidx.activity.ComponentActivity")
        if (on) {
            if (metricsWatches.containsKey(activity)) return
            val resources = activity.resources
            lateinit var watch: MetricsWatch
            val listener = Consumer<Configuration> {
                val density = activity.resources.displayMetrics.density
                val fontScale = activity.resources.configuration.fontScale
                if (density != watch.density || fontScale != watch.fontScale) {
                    watch.density = density
                    watch.fontScale = fontScale
                    host.emitter.plainNow(activity, METRICS_EVENT)
                }
            }
            watch = MetricsWatch(listener, resources.displayMetrics.density, resources.configuration.fontScale)
            metricsWatches[activity] = watch
            owner.addOnConfigurationChangedListener(listener)
        } else {
            metricsWatches.remove(activity)?.let { owner.removeOnConfigurationChangedListener(it.listener) }
        }
    }

    override fun close() {
        for ((activity, watch) in metricsWatches) {
            (activity as? ComponentActivity)?.removeOnConfigurationChangedListener(watch.listener)
        }
        metricsWatches.clear()
    }

    companion object {
        private const val METRICS_EVENT = "@metricschange"
        private const val LAID_OUT_EVENT = "@laidout"
    }
}
