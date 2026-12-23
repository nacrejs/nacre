// The layout group: a subview's LayoutParams (view.layout in JS),
// reading layout results (frame, position, measure), the layoutchange event; the state of
// LinearLayout, FrameLayout and ConstraintLayout themselves, and ViewGroup's clipChildren /
// clipToPadding. The JS side is in builtin/parts/31-layout.js.
//
// JS is the source of truth for state: this side only sets the values JS passes onto native
// (lengths already converted to pixels, names already checked in JS) and does not read them back.
// Layout values (frame, position) are read from native. Members starting with @ are only for
// 31-layout.js, not API:
//   @layout                   after a subview is put into its parent (or its layout changed),
//                             builds LayoutParams for the parent's type
//   @frame / @locationInWindow / @locationOnScreen   layout results, pixels; null if never laid out
//   @measure                  measures once under the given constraints and returns the measured
//                             pixels
//   @id                       the view's id (ConstraintLayout finds constraint targets by id;
//                             issued by JS)
//   @layout.viewId (class-level)  issues a new id (View.generateViewId())
package nacre.runtime

import android.content.Context
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import androidx.constraintlayout.widget.ConstraintLayout

private typealias CLParams = ConstraintLayout.LayoutParams
private typealias LLParams = LinearLayout.LayoutParams
private typealias FLParams = FrameLayout.LayoutParams
private typealias MarginParams = ViewGroup.MarginLayoutParams
private typealias BaseParams = ViewGroup.LayoutParams

internal class LayoutDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        View::class.java to "View",
        ViewGroup::class.java to "ViewGroup",
        LinearLayout::class.java to "LinearLayout",
        FrameLayout::class.java to "FrameLayout",
        ConstraintLayout::class.java to "ConstraintLayout",
    )

    // ---- Names <-> values (in ascending order of value) ----

    private val sizes = EnumTable(
        "wrapContent" to BaseParams.WRAP_CONTENT,
        "matchParent" to BaseParams.MATCH_PARENT,
        "matchConstraint" to CLParams.MATCH_CONSTRAINT,
    )
    private val chainStyles = EnumTable(
        "spread" to CLParams.CHAIN_SPREAD,
        "spreadInside" to CLParams.CHAIN_SPREAD_INSIDE,
        "packed" to CLParams.CHAIN_PACKED,
    )
    private val wrapBehaviors = EnumTable(
        "included" to CLParams.WRAP_BEHAVIOR_INCLUDED,
        "horizontalOnly" to CLParams.WRAP_BEHAVIOR_HORIZONTAL_ONLY,
        "verticalOnly" to CLParams.WRAP_BEHAVIOR_VERTICAL_ONLY,
        "skipped" to CLParams.WRAP_BEHAVIOR_SKIPPED,
    )
    private val measureModes = EnumTable(
        "unspecified" to View.MeasureSpec.UNSPECIFIED,
        "exactly" to View.MeasureSpec.EXACTLY,
        "atMost" to View.MeasureSpec.AT_MOST,
    )

    // The three Gravity tables (gravityHorizontal / gravityVertical / gravityClip) are shared with
    // the text group, in Gravity.kt. A table name can only be registered by one domain: registered
    // here, and the text group (TextDomain) takes them directly. Horizontally, layout gravity only
    // uses start / end, not left / right; JS (31-layout.js) filters them out
    override val enums: Map<String, EnumTable<*>> = mapOf(
        "layoutSize" to sizes,
        "chainStyle" to chainStyles,
        "wrapBehavior" to wrapBehaviors,
    ) + Gravities.enums

    // ---- Constructing objects: created by 10-view.js on attach; the first object among the
    // arguments is the activity ----

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? {
        val context = objects.getOrNull(0) as? Context
            ?: throw NacreTypeError("new $className: argument 1 must be a Context")
        return when (className) {
            "FrameLayout" -> NacreFrameLayout(context)
            "ConstraintLayout" -> NacreConstraintLayout(context)
            else -> null
        }
    }

    // ---- Layout values: layout results, pixels; null if never laid out ----

    override fun read(target: Any, name: String): String? {
        if (target !is View) return null
        return when (name) {
            "@frame" -> if (!target.isLaidOut) "null"
                else "[${target.left},${target.top},${target.width},${target.height}]"
            "@locationInWindow", "@locationOnScreen" -> if (!target.isLaidOut) "null" else {
                val xy = IntArray(2)
                if (name == "@locationInWindow") target.getLocationInWindow(xy) else target.getLocationOnScreen(xy)
                "[${xy[0]},${xy[1]}]"
            }
            else -> null
        }
    }

    // ---- State: the values JS passes are already converted (lengths are pixels); this side only
    // checks types ----

    override fun write(target: Any, name: String, value: Any?): Boolean {
        if (target !is View) return false
        when (name) {
            // ConstraintLayout finds constraint targets by id; ids are issued by JS (see
            // 31-layout.js)
            "@id" -> { target.id = int(value, name); return true }
            "minimumWidth" -> { target.minimumWidth = int(value, name); return true }
            "minimumHeight" -> { target.minimumHeight = int(value, name); return true }
        }
        if (target is ViewGroup) when (name) {
            "clipChildren" -> { target.clipChildren = bool(value, name); return true }
            "clipToPadding" -> { target.clipToPadding = bool(value, name); return true }
        }
        if (target is LinearLayout) when (name) {
            "gravity" -> { target.gravity = gravity(value, name); return true }
            // null means "the sum of the subviews' weights": writing 0 in Java means the same (it
            // is only used when greater than 0)
            "weightSum" -> { target.weightSum = if (value == null) 0f else float(value, name); return true }
            "isBaselineAligned" -> { target.isBaselineAligned = bool(value, name); return true }
            "isMeasureWithLargestChildEnabled" -> { target.isMeasureWithLargestChildEnabled = bool(value, name); return true }
        }
        if (target is FrameLayout && name == "measureAllChildren") {
            target.measureAllChildren = bool(value, name)
            return true
        }
        if (target is ConstraintLayout) when (name) {
            "minWidth" -> { target.minWidth = int(value, name); return true }
            "minHeight" -> { target.minHeight = int(value, name); return true }
            // null means no limit: ConstraintLayout's own default is Integer.MAX_VALUE
            "maxWidth" -> { target.maxWidth = if (value == null) Int.MAX_VALUE else int(value, name); return true }
            "maxHeight" -> { target.maxHeight = if (value == null) Int.MAX_VALUE else int(value, name); return true }
        }
        return false
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target !is View) return null
        when (name) {
            "@layout" -> applyLayout(target, args.getOrNull(0) as? Map<*, *>
                ?: throw NacreTypeError("@layout: expected an object"))
            "@measure" -> return measure(target, args)
            else -> return null
        }
        return "null"
    }

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? =
        if (className == "@layout" && name == "viewId") View.generateViewId().toString() else null

    // ---- A subview's LayoutParams ----
    //
    // A new one is built every time, for the parent's current type: the parent's own
    // generateLayoutParams (a protected public API, dispatched on the parent's actual type)
    // converts the width and height into its type, then the margins and each type's own fields are
    // filled in. When width and height are null, the parent's generateDefaultLayoutParams is used
    // (a vertical LinearLayout is matchParent × wrapContent, FrameLayout is matchParent ×
    // matchParent, ConstraintLayout is wrapContent × wrapContent). For parents that are not
    // recognized (ViewGroups from other groups later) only width, height and margins are set
    private fun applyLayout(child: View, spec: Map<*, *>) {
        val parent = child.parent as? ViewGroup ?: return
        val inConstraint = parent is ConstraintLayout
        val width = size(spec["width"], inConstraint, "width")
        val height = size(spec["height"], inConstraint, "height")
        val defaults = if (width == null || height == null) generateDefault(parent) else null
        val params = generate(parent, BaseParams(width ?: defaults!!.width, height ?: defaults!!.height))
        if (params is MarginParams) {
            val m = ints(spec["margin"], 4, "margin")
            params.marginStart = m[0]
            params.topMargin = m[1]
            params.marginEnd = m[2]
            params.bottomMargin = m[3]
        }
        when (params) {
            is LLParams -> {
                params.weight = float(spec["weight"], "weight")
                params.gravity = spec["gravity"]?.let { gravity(it, "gravity") } ?: -1
            }
            is FLParams -> params.gravity = spec["gravity"]?.let { gravity(it, "gravity") } ?: FLParams.UNSPECIFIED_GRAVITY
            is CLParams -> (spec["constraints"] as? Map<*, *>)?.let { constrain(params, it) }
        }
        child.layoutParams = params
    }

    // Width and height: pixels or a name; null uses the parent's default. matchConstraint is only
    // recognized by ConstraintLayout; under other parents JS has already replaced it with null
    private fun size(value: Any?, inConstraint: Boolean, where: String): Int? = when (value) {
        null -> null
        is Double -> value.toInt()
        "matchConstraint" -> if (inConstraint) CLParams.MATCH_CONSTRAINT else null
        is String -> sizes.forArgument(where, value)
        else -> throw NacreTypeError("$where: expected a size in pixels or a name")
    }

    // These two on ViewGroup are protected public APIs (not hidden APIs), dispatched on the
    // parent's actual type
    private val generateFrom = ViewGroup::class.java
        .getDeclaredMethod("generateLayoutParams", BaseParams::class.java)
        .apply { isAccessible = true }
    private val generateDefaultMethod = ViewGroup::class.java
        .getDeclaredMethod("generateDefaultLayoutParams")
        .apply { isAccessible = true }

    private fun generate(parent: ViewGroup, from: BaseParams): BaseParams =
        generateFrom.invoke(parent, from) as BaseParams

    private fun generateDefault(parent: ViewGroup): BaseParams =
        generateDefaultMethod.invoke(parent) as BaseParams

    // ---- ConstraintLayout constraints: JS has already replaced the targets with ids (the parent
    // is "parent") ----

    private fun constrain(p: CLParams, c: Map<*, *>) {
        (c["anchors"] as? Map<*, *>)?.forEach { (field, target) ->
            val set = anchors[field] ?: throw NacreTypeError("constraints: unknown anchor $field")
            set(p, targetId(target, "constraints"))
        }
        p.horizontalBias = float(c["horizontalBias"], "horizontalBias")
        p.verticalBias = float(c["verticalBias"], "verticalBias")
        p.horizontalChainStyle = chainStyles.forArgument("horizontalChainStyle", c["horizontalChainStyle"])
        p.verticalChainStyle = chainStyles.forArgument("verticalChainStyle", c["verticalChainStyle"])
        // Chain weights: UNSET (-1) when not set
        p.horizontalWeight = (c["horizontalWeight"] as? Double)?.toFloat() ?: CLParams.UNSET.toFloat()
        p.verticalWeight = (c["verticalWeight"] as? Double)?.toFloat() ?: CLParams.UNSET.toFloat()
        p.dimensionRatio = c["dimensionRatio"] as? String
        p.constrainedWidth = bool(c["constrainedWidth"], "constrainedWidth")
        p.constrainedHeight = bool(c["constrainedHeight"], "constrainedHeight")
        // matchConstraint size: percent when a percentage is given, otherwise spread (fills the
        // space between the two anchors). A maximum of 0 means no limit in ConstraintLayout
        val widthPercent = c["widthPercent"] as? Double
        p.matchConstraintDefaultWidth =
            if (widthPercent != null) CLParams.MATCH_CONSTRAINT_PERCENT else CLParams.MATCH_CONSTRAINT_SPREAD
        if (widthPercent != null) p.matchConstraintPercentWidth = widthPercent.toFloat()
        val heightPercent = c["heightPercent"] as? Double
        p.matchConstraintDefaultHeight =
            if (heightPercent != null) CLParams.MATCH_CONSTRAINT_PERCENT else CLParams.MATCH_CONSTRAINT_SPREAD
        if (heightPercent != null) p.matchConstraintPercentHeight = heightPercent.toFloat()
        p.matchConstraintMinWidth = int(c["minWidth"], "minWidth")
        p.matchConstraintMinHeight = int(c["minHeight"], "minHeight")
        p.matchConstraintMaxWidth = (c["maxWidth"] as? Double)?.toInt() ?: 0
        p.matchConstraintMaxHeight = (c["maxHeight"] as? Double)?.toInt() ?: 0
        (c["circle"] as? List<*>)?.let { circle ->
            p.circleConstraint = targetId(circle.getOrNull(0), "circle")
            p.circleRadius = int(circle.getOrNull(1), "circle.radius")
            p.circleAngle = float(circle.getOrNull(2), "circle.angle")
        }
        // Margins while gone: top, bottom, start, end, baseline; GONE_UNSET when not set
        val gone = (c["goneMargin"] as? List<*>)?.map { (it as? Double)?.toInt() ?: CLParams.GONE_UNSET }
        if (gone != null && gone.size == 5) {
            p.goneTopMargin = gone[0]
            p.goneBottomMargin = gone[1]
            p.goneStartMargin = gone[2]
            p.goneEndMargin = gone[3]
            p.goneBaselineMargin = gone[4]
        }
        p.baselineMargin = int(c["baselineMargin"], "baselineMargin")
        p.wrapBehaviorInParent = wrapBehaviors.forArgument("wrapBehaviorInParent", c["wrapBehaviorInParent"])
    }

    private fun targetId(value: Any?, where: String): Int = when (value) {
        "parent" -> CLParams.PARENT_ID
        is Double -> value.toInt()
        else -> throw NacreTypeError("$where: expected \"parent\" or a view id")
    }

    private val anchors: Map<String, (CLParams, Int) -> Unit> = mapOf(
        "startToStart" to { p, v -> p.startToStart = v },
        "startToEnd" to { p, v -> p.startToEnd = v },
        "endToStart" to { p, v -> p.endToStart = v },
        "endToEnd" to { p, v -> p.endToEnd = v },
        "topToTop" to { p, v -> p.topToTop = v },
        "topToBottom" to { p, v -> p.topToBottom = v },
        "bottomToTop" to { p, v -> p.bottomToTop = v },
        "bottomToBottom" to { p, v -> p.bottomToBottom = v },
        "baselineToBaseline" to { p, v -> p.baselineToBaseline = v },
        "baselineToTop" to { p, v -> p.baselineToTop = v },
        "baselineToBottom" to { p, v -> p.baselineToBottom = v },
    )

    // ---- Measuring once ----
    //
    // The arguments are one pair each for width and height (mode name, pixels). If the measured
    // result differs from the previous one, a new layout is requested: the parent later positions
    // it using the measured size, and without re-measuring it would be positioned by this result
    private fun measure(v: View, args: List<*>): String {
        if (args.size < 4) throw NacreTypeError("@measure: expected 4 values")
        val widthSpec = spec(args[0], args[1])
        val heightSpec = spec(args[2], args[3])
        val oldWidth = v.measuredWidth
        val oldHeight = v.measuredHeight
        v.measure(widthSpec, heightSpec)
        val width = v.measuredWidth
        val height = v.measuredHeight
        if (width != oldWidth || height != oldHeight) v.requestLayout()
        return "[$width,$height]"
    }

    private fun spec(mode: Any?, size: Any?): Int =
        View.MeasureSpec.makeMeasureSpec(int(size, "measure").coerceIn(0, MAX_SPEC_SIZE), measureModes.forArgument("measure", mode))

    // ---- Events: layoutchange ----

    private val layoutListeners = java.util.WeakHashMap<View, View.OnLayoutChangeListener>()

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (target !is View || type != "layoutchange") return false
        if (on) {
            // The system calls this on every layout, even when the four edges did not change. It is
            // only sent when the edges changed: otherwise a JS listener that changes layout once
            // would keep layout running forever. No data; read frame for the position. The callback
            // receives the View itself, not an id
            val listener = View.OnLayoutChangeListener { v, l, t, r, b, ol, ot, or, ob ->
                if (l != ol || t != ot || r != or || b != ob) host.emitter.plain(v, "layoutchange")
            }
            layoutListeners.put(target, listener)?.let(target::removeOnLayoutChangeListener)
            target.addOnLayoutChangeListener(listener)
        } else {
            layoutListeners.remove(target)?.let(target::removeOnLayoutChangeListener)
        }
        return true
    }

    override fun close() {
        for ((view, listener) in layoutListeners) view.removeOnLayoutChangeListener(listener)
        layoutListeners.clear()
    }

    // ---- Small helpers: JS has already converted per Web IDL; this side only validates ----

    // Array of Gravity names -> value (Gravity.kt). JS has already checked the names; this is a
    // second guard
    private fun gravity(value: Any?, where: String): Int = Gravities.forArgument(value, where)

    private fun names(value: Any?, where: String): List<*> =
        value as? List<*> ?: throw NacreTypeError("$where: expected an array of names")

    private fun int(value: Any?, where: String): Int =
        (value as? Double)?.toInt() ?: throw NacreTypeError("$where: expected a number")

    private fun ints(value: Any?, count: Int, where: String): List<Int> {
        val list = value as? List<*>
        if (list == null || list.size != count) throw NacreTypeError("$where: expected $count numbers")
        return list.map { int(it, where) }
    }

    private fun float(value: Any?, where: String): Float =
        (value as? Double)?.toFloat() ?: throw NacreTypeError("$where: expected a number")

    private fun bool(value: Any?, where: String): Boolean =
        value as? Boolean ?: throw NacreTypeError("$where: expected a boolean")

    companion object {
        private const val MAX_SPEC_SIZE = (1 shl 30) - 1
    }
}
