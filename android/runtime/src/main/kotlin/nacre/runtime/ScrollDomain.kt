// The scrolling group: scroll position, scroll bars, overscroll effect, fading edges, nested
// scrolling and the scroll event on View; ScrollView, HorizontalScrollView. The JS side is in
// builtin/parts/36-scroll.js.
//
// JS is the source of truth for state: JS has already converted dp to pixels and checked types and
// ranges; this side only sets. Only the scroll position is read from native (the system changes it
// too: one swipe of a finger and it changes). Colors cross the bridge as unsigned ARGB integers.
package nacre.runtime

import android.graphics.drawable.Drawable
import android.view.View
import android.widget.HorizontalScrollView
import android.widget.ScrollView

internal class ScrollDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        // View is created by ViewDomain; it is registered here so that the scrolling members on
        // View also ask this group
        View::class.java to "View",
        ScrollView::class.java to "ScrollView",
        HorizontalScrollView::class.java to "HorizontalScrollView",
    )

    // ---- Enums (names are handed to JS, and misspelled ones are caught on the spot in JS) ----

    private val overScrollModes = EnumTable(
        "always" to View.OVER_SCROLL_ALWAYS,
        "ifContentScrolls" to View.OVER_SCROLL_IF_CONTENT_SCROLLS,
        "never" to View.OVER_SCROLL_NEVER)

    private val scrollBarStyles = EnumTable(
        "insideOverlay" to View.SCROLLBARS_INSIDE_OVERLAY,
        "insideInset" to View.SCROLLBARS_INSIDE_INSET,
        "outsideOverlay" to View.SCROLLBARS_OUTSIDE_OVERLAY,
        "outsideInset" to View.SCROLLBARS_OUTSIDE_INSET)

    private val scrollbarPositions = EnumTable(
        "default" to View.SCROLLBAR_POSITION_DEFAULT,
        "left" to View.SCROLLBAR_POSITION_LEFT,
        "right" to View.SCROLLBAR_POSITION_RIGHT)

    // Bitmask: one name per bit
    private val scrollIndicators = EnumTable(
        "top" to View.SCROLL_INDICATOR_TOP,
        "bottom" to View.SCROLL_INDICATOR_BOTTOM,
        "left" to View.SCROLL_INDICATOR_LEFT,
        "right" to View.SCROLL_INDICATOR_RIGHT,
        "start" to View.SCROLL_INDICATOR_START,
        "end" to View.SCROLL_INDICATOR_END)

    // Scroll directions. canScroll accepts all four; fullScroll / pageScroll / arrowScroll use the
    // focus direction constants FOCUS_* in Java; the vertical ones only accept up / down and the
    // horizontal ones only left / right (JS checks them separately)
    private val directions = EnumTable(
        "up" to View.FOCUS_UP,
        "down" to View.FOCUS_DOWN,
        "left" to View.FOCUS_LEFT,
        "right" to View.FOCUS_RIGHT)

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "overScrollMode" to overScrollModes,
        "scrollBarStyle" to scrollBarStyles,
        "verticalScrollbarPosition" to scrollbarPositions,
        "scrollIndicator" to scrollIndicators,
        "scrollDirection" to directions,
    )

    // ---- Value conversion (JS has already converted types per Web IDL; this side only validates)
    // ----

    private fun int(v: Any?, what: String): Int =
        (v as? Double)?.toInt() ?: throw NacreTypeError("$what must be a number")

    private fun bool(v: Any?, what: String): Boolean =
        v as? Boolean ?: throw NacreTypeError("$what must be a boolean")

    private fun color(v: Any?, what: String): Int {
        val d = v as? Double ?: throw NacreTypeError("$what must be a color")
        if (d < 0 || d > 0xFFFFFFFFL.toDouble() || d != Math.floor(d)) throw NacreTypeError("$what must be a color")
        return d.toLong().toInt()
    }

    private fun drawableArg(objects: List<Any?>, where: String): Drawable? {
        val o = objects.getOrNull(0) ?: return null
        return o as? Drawable ?: throw NacreTypeError("$where: argument 1 must be a Drawable")
    }

    // ---- Constructing objects ----

    // Created by 10-view.js on attach: the first object among the arguments is the activity. No
    // system default style (defStyleAttr = 0): scroll bars and fading are off, and the scroll bar
    // has no thumb; the styling is up to JS (the defaults were measured)
    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? {
        val context = objects.getOrNull(0) as? android.content.Context
            ?: throw NacreTypeError("new $className: argument 1 must be a Context")
        return when (className) {
            "ScrollView" -> ScrollView(context, null, 0)
            "HorizontalScrollView" -> HorizontalScrollView(context, null, 0)
            // View is created by ViewDomain (listed before this in Domains.kt), so it never gets
            // here
            else -> throw NacreTypeError("Illegal constructor: $className cannot be constructed")
        }
    }

    // ---- Reading properties: only the scroll position (pixels) ----

    override fun read(target: Any, name: String): String? {
        val v = target as? View ?: return null
        return when (name) {
            "scrollX" -> v.scrollX.toString()
            "scrollY" -> v.scrollY.toString()
            else -> null
        }
    }

    // ---- Writing properties ----

    override fun write(target: Any, name: String, value: Any?): Boolean = when (target) {
        is ScrollView -> writeScrollView(target, name, value) || writeView(target, name, value)
        is HorizontalScrollView -> writeHorizontal(target, name, value) || writeView(target, name, value)
        is View -> writeView(target, name, value)
        else -> false
    }

    private fun writeView(v: View, name: String, value: Any?): Boolean {
        when (name) {
            // ScrollView overrides scrollTo, clamping it to the content's range
            "scrollX" -> v.scrollX = int(value, name)
            "scrollY" -> v.scrollY = int(value, name)
            "overScrollMode" -> v.overScrollMode = overScrollModes.forProperty(name, value)
            "isVerticalScrollBarEnabled" -> v.isVerticalScrollBarEnabled = bool(value, name)
            "isHorizontalScrollBarEnabled" -> v.isHorizontalScrollBarEnabled = bool(value, name)
            "isScrollbarFadingEnabled" -> v.isScrollbarFadingEnabled = bool(value, name)
            "scrollBarFadeDuration" -> v.scrollBarFadeDuration = int(value, name)
            "scrollBarDefaultDelayBeforeFade" -> v.scrollBarDefaultDelayBeforeFade = int(value, name)
            "scrollBarSize" -> v.scrollBarSize = int(value, name)
            "scrollBarStyle" -> v.scrollBarStyle = scrollBarStyles.forProperty(name, value)
            "verticalScrollbarPosition" -> v.verticalScrollbarPosition = scrollbarPositions.forProperty(name, value)
            "scrollIndicators" -> {
                val list = value as? List<*> ?: throw NacreTypeError("$name must be an array")
                var bits = 0
                for (item in list) bits = bits or scrollIndicators.forProperty(name, item)
                v.scrollIndicators = bits
            }
            "isVerticalFadingEdgeEnabled" -> v.isVerticalFadingEdgeEnabled = bool(value, name)
            "isHorizontalFadingEdgeEnabled" -> v.isHorizontalFadingEdgeEnabled = bool(value, name)
            "fadingEdgeLength" -> v.setFadingEdgeLength(int(value, name))
            "isNestedScrollingEnabled" -> v.isNestedScrollingEnabled = bool(value, name)
            else -> return false
        }
        return true
    }

    private fun writeScrollView(v: ScrollView, name: String, value: Any?): Boolean {
        when (name) {
            "isFillViewport" -> v.isFillViewport = bool(value, name)
            "isSmoothScrollingEnabled" -> v.isSmoothScrollingEnabled = bool(value, name)
            "topEdgeEffectColor" -> v.topEdgeEffectColor = color(value, name)
            "bottomEdgeEffectColor" -> v.bottomEdgeEffectColor = color(value, name)
            else -> return false
        }
        return true
    }

    private fun writeHorizontal(v: HorizontalScrollView, name: String, value: Any?): Boolean {
        when (name) {
            "isFillViewport" -> v.isFillViewport = bool(value, name)
            "isSmoothScrollingEnabled" -> v.isSmoothScrollingEnabled = bool(value, name)
            "leftEdgeEffectColor" -> v.leftEdgeEffectColor = color(value, name)
            "rightEdgeEffectColor" -> v.rightEdgeEffectColor = color(value, name)
            else -> return false
        }
        return true
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target is ScrollView) callScrollView(target, name, args, objects)?.let { return it }
        if (target is HorizontalScrollView) callHorizontal(target, name, args)?.let { return it }
        val v = target as? View ?: return null
        when (name) {
            // Whether it can scroll in this direction (Java uses the sign)
            "canScroll" -> return when (directions.forArgument("direction", args.getOrNull(0))) {
                View.FOCUS_UP -> v.canScrollVertically(-1)
                View.FOCUS_DOWN -> v.canScrollVertically(1)
                View.FOCUS_LEFT -> v.canScrollHorizontally(-1)
                else -> v.canScrollHorizontally(1)
            }.toString()
            "setVerticalScrollbarThumbDrawable" -> v.verticalScrollbarThumbDrawable = drawableArg(objects, name)
            "setVerticalScrollbarTrackDrawable" -> v.verticalScrollbarTrackDrawable = drawableArg(objects, name)
            "setHorizontalScrollbarThumbDrawable" -> v.horizontalScrollbarThumbDrawable = drawableArg(objects, name)
            "setHorizontalScrollbarTrackDrawable" -> v.horizontalScrollbarTrackDrawable = drawableArg(objects, name)
            else -> return null
        }
        return "null"
    }

    private fun callScrollView(v: ScrollView, name: String, args: List<*>, objects: List<Any?>): String? {
        when (name) {
            // Only takes the vertical direction
            "smoothScrollTo" -> v.smoothScrollTo(v.scrollX, int(args.getOrNull(0), name))
            "fling" -> v.fling(int(args.getOrNull(0), name))
            "fullScroll" -> return v.fullScroll(directions.forArgument("direction", args.getOrNull(0))).toString()
            "pageScroll" -> return v.pageScroll(directions.forArgument("direction", args.getOrNull(0))).toString()
            "arrowScroll" -> return v.arrowScroll(directions.forArgument("direction", args.getOrNull(0))).toString()
            "scrollToDescendant" -> v.scrollToDescendant(
                objects.getOrNull(0) as? View ?: throw NacreTypeError("$name: argument 1 must be a View"))
            else -> return null
        }
        return "null"
    }

    private fun callHorizontal(v: HorizontalScrollView, name: String, args: List<*>): String? {
        when (name) {
            "smoothScrollTo" -> v.smoothScrollTo(int(args.getOrNull(0), name), v.scrollY)
            "fling" -> v.fling(int(args.getOrNull(0), name))
            "fullScroll" -> return v.fullScroll(directions.forArgument("direction", args.getOrNull(0))).toString()
            "pageScroll" -> return v.pageScroll(directions.forArgument("direction", args.getOrNull(0))).toString()
            "arrowScroll" -> return v.arrowScroll(directions.forArgument("direction", args.getOrNull(0))).toString()
            else -> return null
        }
        return "null"
    }

    // scroll: dispatched synchronously on the main thread when the scroll position changes so JS can
    // stay in sync with the current frame (read scrollX / scrollY for the position)
    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val view = target as? View ?: return false
        if (type != "scroll") return false
        if (on) {
            view.setOnScrollChangeListener { v, _, _, _, _ -> host.emitter.plainNow(v, "scroll") }
        } else {
            view.setOnScrollChangeListener(null)
        }
        return true
    }
}
