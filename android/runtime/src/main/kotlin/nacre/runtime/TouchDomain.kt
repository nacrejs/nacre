// The touch and gesture group: View's touch events (touchstart / touchmove / touchend /
// touchcancel) and longclick; the clickable, long-clickable, enabled, pressed, haptic feedback,
// click sound and keep-parent-from-intercepting states; performClick, performLongClick,
// performHapticFeedback; GestureDetector, ScaleGestureDetector, VelocityTracker; the activity's
// ViewConfiguration. The JS side is in builtin/parts/35-touch.js.
//
// How it works:
//   When a view has touch listeners, attached detectors, or disallowsParentIntercept on, an
//   OnTouchListener is installed (Touch). On touch down it first tells the parent not to intercept
//   on the view's behalf (if that is on), then records the event to send to JS and feeds it to the
//   attached detectors; when there are touch listeners, or some detector has listeners, it calls
//   onTouchEvent itself once (click and pressed state work as usual) and answers "handled", so the
//   whole gesture belongs to it. JS only receives events on the next turn and cannot answer in
//   time, so this side claims the gesture for it. Detectors are created by JS for the activity when
//   the view is attached, and handed to the view through @touchDetectors.
//
// Lengths handed to JS are dp (pixels divided by the activity's density), angles are degrees, and
// times use the same clock as performance.now() (SystemClock.uptimeMillis minus the offset JS
// reported here at startup).
package nacre.runtime

import android.app.Activity
import android.content.Context
import android.os.Build
import android.view.GestureDetector
import android.view.HapticFeedbackConstants
import android.view.InputDevice
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.VelocityTracker
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import org.json.JSONArray
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.util.WeakHashMap
import kotlin.math.abs
import kotlin.math.hypot

internal class TouchDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        // View / ViewGroup are created by ViewDomain / LayoutDomain and Activity by the system; they
        // are registered here so that their members also ask this group
        View::class.java to "View",
        ViewGroup::class.java to "ViewGroup",
        Activity::class.java to "Activity",
        NacreGestureDetector::class.java to "GestureDetector",
        NacreScaleGestureDetector::class.java to "ScaleGestureDetector",
        NacreVelocityTracker::class.java to "VelocityTracker",
    )

    // ---- Enums ----

    // HapticFeedbackConstants. KEYBOARD_PRESS and KEYBOARD_TAP are the same value, and both names
    // are accepted; the ones that only exist from Android 14 are not in the table below 14 (writing
    // them throws TypeError, listing the ones this device has)
    private val hapticConstants: EnumTable<Int> = run {
        val entries = ArrayList<Pair<String, Int>>()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            entries += "noHaptics" to HapticFeedbackConstants.NO_HAPTICS
        }
        entries += listOf(
            "longPress" to HapticFeedbackConstants.LONG_PRESS,
            "virtualKey" to HapticFeedbackConstants.VIRTUAL_KEY,
            "keyboardTap" to HapticFeedbackConstants.KEYBOARD_TAP,
            "keyboardPress" to HapticFeedbackConstants.KEYBOARD_PRESS,
            "clockTick" to HapticFeedbackConstants.CLOCK_TICK,
            "contextClick" to HapticFeedbackConstants.CONTEXT_CLICK,
            "keyboardRelease" to HapticFeedbackConstants.KEYBOARD_RELEASE,
            "virtualKeyRelease" to HapticFeedbackConstants.VIRTUAL_KEY_RELEASE,
            "textHandleMove" to HapticFeedbackConstants.TEXT_HANDLE_MOVE,
            "gestureStart" to HapticFeedbackConstants.GESTURE_START,
            "gestureEnd" to HapticFeedbackConstants.GESTURE_END,
            "confirm" to HapticFeedbackConstants.CONFIRM,
            "reject" to HapticFeedbackConstants.REJECT,
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            entries += listOf(
                "toggleOn" to HapticFeedbackConstants.TOGGLE_ON,
                "toggleOff" to HapticFeedbackConstants.TOGGLE_OFF,
                "gestureThresholdActivate" to HapticFeedbackConstants.GESTURE_THRESHOLD_ACTIVATE,
                "gestureThresholdDeactivate" to HapticFeedbackConstants.GESTURE_THRESHOLD_DEACTIVATE,
                "dragStart" to HapticFeedbackConstants.DRAG_START,
                "segmentTick" to HapticFeedbackConstants.SEGMENT_TICK,
                "segmentFrequentTick" to HapticFeedbackConstants.SEGMENT_FREQUENT_TICK,
            )
        }
        EnumTable(*entries.toTypedArray())
    }

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "hapticFeedback" to hapticConstants,
        "toolType" to TOOL_TYPES,
        "touchIntercept" to INTERCEPT_MODES,
    )

    // ---- Value conversion (JS has already converted per Web IDL and checked; this side only
    // validates) ----

    private fun bool(v: Any?, what: String): Boolean =
        v as? Boolean ?: throw NacreTypeError("$what must be a boolean")

    private fun double(v: Any?, what: String): Double =
        (v as? Double)?.takeIf { it.isFinite() } ?: throw NacreTypeError("$what must be a number")

    private fun contextArg(objects: List<Any?>, what: String): Context =
        objects.getOrNull(0) as? Context ?: throw NacreTypeError("$what: argument 1 must be a Context")

    // ---- Constructing objects ----

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? = when (className) {
        // Detectors are created by 35-touch.js when the view is attached; the object among the
        // arguments is the activity
            "GestureDetector" -> {
                val context = contextArg(objects, "new GestureDetector")
                val listener = GestureListener(host.emitter, clock, context)
                NacreGestureDetector(context, listener).also { listener.detector = it }
            }
            "ScaleGestureDetector" -> {
                val context = contextArg(objects, "new ScaleGestureDetector")
                val listener = ScaleListener(host.emitter, clock, context)
                NacreScaleGestureDetector(context, listener).also { listener.detector = it }
            }
        "VelocityTracker" -> NacreVelocityTracker()
        else -> null
    }

    // ---- Properties ----

    override fun read(target: Any, name: String): String? = when {
        target is View && name == "isPressed" -> target.isPressed.toString()
        target is Activity && name == "viewConfiguration" -> viewConfiguration(target)
        target is NacreScaleGestureDetector && name == "isInProgress" -> target.isInProgress.toString()
        else -> null
    }

    override fun write(target: Any, name: String, value: Any?): Boolean {
        when (target) {
            is ViewGroup -> when (name) {
                "touchIntercept" -> {
                    val mode = INTERCEPT_MODES.forProperty("touchIntercept", value)
                    interceptOf(target).mode = mode
                    refreshIntercept(target)
                }
                else -> return writeView(target, name, value)
            }
            is View -> if (!writeView(target, name, value)) return false
            is NacreGestureDetector -> when (name) {
                "isLongpressEnabled" -> target.setIsLongpressEnabled(bool(value, name))
                else -> return false
            }
            is NacreScaleGestureDetector -> when (name) {
                "isQuickScaleEnabled" -> target.isQuickScaleEnabled = bool(value, name)
                "isStylusScaleEnabled" -> target.isStylusScaleEnabled = bool(value, name)
                else -> return false
            }
            else -> return false
        }
        return true
    }

    private fun writeView(target: View, name: String, value: Any?): Boolean {
        when (name) {
            // Clickable, long-clickable: JS passes the value native should actually have (the
            // written value, or listening to click / longclick, or selectable)
            "isClickable" -> target.isClickable = bool(value, name)
            "isLongClickable" -> target.isLongClickable = bool(value, name)
            "isEnabled" -> target.isEnabled = bool(value, name)
            "isPressed" -> target.isPressed = bool(value, name)
            "isHapticFeedbackEnabled" -> target.isHapticFeedbackEnabled = bool(value, name)
            "isSoundEffectsEnabled" -> target.isSoundEffectsEnabled = bool(value, name)
            "disallowsParentIntercept" -> {
                touchOf(target).disallowParent = bool(value, name)
                refresh(target)
            }
            else -> return false
        }
        return true
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        when (target) {
            is View -> when (name) {
                "performClick" -> return target.performClick().toString()
                "performLongClick" -> return target.performLongClick().toString()
                "requestDisallowInterceptTouchEvent" -> {
                    target.parent?.requestDisallowInterceptTouchEvent(bool(args.getOrNull(0), name))
                    return "null"
                }
                "performHapticFeedback" -> {
                    val constant = hapticConstants.forArgument("performHapticFeedback", args.getOrNull(0))
                    var flags = 0
                    if (bool(args.getOrNull(1), "ignoreViewSetting")) {
                        flags = flags or HapticFeedbackConstants.FLAG_IGNORE_VIEW_SETTING
                    }
                    // From Android 13 this has no effect for ordinary apps (per the system docs);
                    // it is passed through anyway
                    @Suppress("DEPRECATION")
                    if (bool(args.getOrNull(2), "ignoreGlobalSetting")) {
                        flags = flags or HapticFeedbackConstants.FLAG_IGNORE_GLOBAL_SETTING
                    }
                    return target.performHapticFeedback(constant, flags).toString()
                }
                // The detectors attached to this view (only for 35-touch.js, not API): exactly this
                // list; empty removes them all
                "@touchDetectors" -> {
                    touchOf(target).detectors = objects.map {
                        it as? FedDetector ?: throw NacreTypeError("@touchDetectors: every item must be a detector")
                    }
                    refresh(target)
                    return "null"
                }
            }
            is NacreVelocityTracker -> when (name) {
                "addMovement" -> {
                    val event = rebuild(args.getOrNull(0))
                    try {
                        target.add(event)
                    } finally {
                        event.recycle()
                    }
                    return "null"
                }
                "getVelocity" -> {
                    val id = args.getOrNull(0)?.let { double(it, "pointerId").toInt() }
                    val max = args.getOrNull(1)?.let { double(it, "maxVelocity").toFloat() }
                    return target.velocity(id, max)
                }
                "clear" -> {
                    target.clear()
                    return "null"
                }
            }
        }
        return null
    }

    // Class-level methods: a few ViewConfiguration timeouts (milliseconds); the @touch clock (used
    // by 35-touch.js at startup)
    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? =
        when (className) {
            "ViewConfiguration" -> when (name) {
                "getTapTimeout" -> ViewConfiguration.getTapTimeout().toString()
                "getDoubleTapTimeout" -> ViewConfiguration.getDoubleTapTimeout().toString()
                "getLongPressTimeout" -> ViewConfiguration.getLongPressTimeout().toString()
                "getJumpTapTimeout" -> ViewConfiguration.getJumpTapTimeout().toString()
                "getPressedStateDuration" -> ViewConfiguration.getPressedStateDuration().toString()
                else -> null
            }
            "@touch" -> when (name) {
                // The current time: the SystemClock.uptimeMillis clock, with a fraction
                "now" -> (System.nanoTime() / 1e6).toString()
                // How many milliseconds this clock is ahead of performance.now()
                "clockOffset" -> {
                    clock.offsetMs = double(args.getOrNull(0), "clockOffset")
                    "null"
                }
                else -> null
            }
            else -> null
        }

    // ---- The activity's ViewConfiguration: pixels converted to dp ----

    private fun viewConfiguration(activity: Activity): String {
        val c = ViewConfiguration.get(activity)
        val density = densityOf(activity)
        return JSONObject()
            .put("touchSlop", c.scaledTouchSlop / density)
            .put("doubleTapSlop", c.scaledDoubleTapSlop / density)
            .put("pagingTouchSlop", c.scaledPagingTouchSlop / density)
            .put("windowTouchSlop", c.scaledWindowTouchSlop / density)
            .put("hoverSlop", c.scaledHoverSlop / density)
            .put("minimumScalingSpan", c.scaledMinimumScalingSpan / density)
            .put("minimumFlingVelocity", c.scaledMinimumFlingVelocity / density)
            .put("maximumFlingVelocity", c.scaledMaximumFlingVelocity / density)
            .put("ambiguousGestureMultiplier", num(c.scaledAmbiguousGestureMultiplier))
            .toString()
    }

    // ---- Touch on views ----

    // One view's touch state: which kinds JS listens to, which detectors are attached, whether
    // disallowsParentIntercept is on. It does not hold the view itself (a WeakHashMap value holding
    // its key strongly would keep the view from ever being collected); the view comes from the
    // callback's arguments
    private inner class Touch : View.OnTouchListener {
        val types = HashSet<String>()
        var detectors: List<FedDetector> = emptyList()
        var disallowParent = false
        private var suppressViewDefault = false
        private var attachedView: WeakReference<View>? = null

        fun needed() = types.isNotEmpty() || detectors.isNotEmpty() || disallowParent

        // Whether to claim the whole gesture for it: there are touch listeners, or some detector
        // has listeners
        fun claims() = types.isNotEmpty() || detectors.any { it.listening }

        fun cancelHostDefault(event: MotionEvent?) {
            val v = attachedView?.get()
            if (suppressViewDefault) return
            suppressViewDefault = true
            if (v != null && event != null && event.actionMasked != MotionEvent.ACTION_DOWN) {
                val cancel = MotionEvent.obtain(event)
                cancel.action = MotionEvent.ACTION_CANCEL
                try {
                    v.onTouchEvent(cancel)
                } finally {
                    cancel.recycle()
                }
            }
        }

        override fun onTouch(v: View, event: MotionEvent): Boolean {
            if (attachedView?.get() !== v) attachedView = WeakReference(v)
            if (event.actionMasked == MotionEvent.ACTION_DOWN) {
                suppressViewDefault = false
                // On touch down the parent has just cleared the previous request and has not yet
                // decided whether to intercept: requesting now takes effect for this gesture
                if (disallowParent) v.parent?.requestDisallowInterceptTouchEvent(true)
            }
            var prevented = false
            val type = typeOf(event)
            if (type != null && type in types) {
                if (host.emitter.jsonNow(v, type, motionJson(event, null, densityOf(v), clock),
                                         "MotionEvent", true)) {
                    prevented = true
                }
            }
            // The detectors could be replaced while feeding (copy just in case)
            for (d in detectors.toList()) {
                d.onPreventDefault = { ev -> cancelHostDefault(ev) }
                if (d.feed(event)) prevented = true
            }
            if (!claims()) return false
            if (prevented) cancelHostDefault(event)
            if (!suppressViewDefault) {
                // After answering "handled" the system no longer calls onTouchEvent, so call it once
                // ourselves: click, long press and pressed state work as usual
                v.onTouchEvent(event)
            }
            if (event.actionMasked == MotionEvent.ACTION_UP || event.actionMasked == MotionEvent.ACTION_CANCEL) {
                suppressViewDefault = false
            }
            return true
        }
    }

    private val touches = WeakHashMap<View, Touch>()

    private fun touchOf(view: View): Touch = touches.getOrPut(view) { Touch() }

    // Only installed when needed: removed when there are no listeners or detectors and
    // disallowsParentIntercept is off
    private fun refresh(view: View) {
        val touch = touches[view] ?: return
        if (touch.needed()) {
            view.setOnTouchListener(touch)
        } else {
            view.setOnTouchListener(null)
            touches.remove(view)
        }
    }

    // ---- Parent interception on ViewGroup ----

    // Tracks touchIntercept mode and 'touchintercept' subscription per ViewGroup. Never holds a
    // strong reference back to the ViewGroup itself.
    private inner class InterceptState : TouchInterceptHandler {
        var mode = INTERCEPT_NONE
        var listening = false
        private var downSlop = 0
        private var activePointerId = MotionEvent.INVALID_POINTER_ID
        private var downX = 0f
        private var downY = 0f

        fun needed() = mode != INTERCEPT_NONE || listening

        override fun onIntercept(group: ViewGroup, ev: MotionEvent, superIntercept: Boolean): Boolean {
            when (ev.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    downSlop = ViewConfiguration.get(group.context).scaledTouchSlop
                    activePointerId = ev.getPointerId(0)
                    downX = ev.x
                    downY = ev.y
                }
                MotionEvent.ACTION_POINTER_UP -> {
                    val idx = ev.actionIndex
                    if (ev.getPointerId(idx) == activePointerId) {
                        val next = if (idx == 0) 1 else 0
                        if (next < ev.pointerCount) {
                            activePointerId = ev.getPointerId(next)
                            downX = ev.getX(next)
                            downY = ev.getY(next)
                        } else {
                            activePointerId = MotionEvent.INVALID_POINTER_ID
                        }
                    }
                }
            }
            var intercepted = superIntercept
            if (!intercepted && mode == INTERCEPT_ALWAYS) {
                intercepted = true
            } else if (!intercepted && mode != INTERCEPT_NONE &&
                       ev.actionMasked == MotionEvent.ACTION_MOVE &&
                       activePointerId != MotionEvent.INVALID_POINTER_ID) {
                val idx = ev.findPointerIndex(activePointerId)
                if (idx >= 0) {
                    val slop = if (downSlop > 0) downSlop else ViewConfiguration.get(group.context).scaledTouchSlop
                    val dx = abs(ev.getX(idx) - downX)
                    val dy = abs(ev.getY(idx) - downY)
                    intercepted = when (mode) {
                        INTERCEPT_VERTICAL -> dy > slop && dy > dx
                        INTERCEPT_HORIZONTAL -> dx > slop && dx > dy
                        INTERCEPT_DRAG -> hypot(dx.toDouble(), dy.toDouble()) > slop
                        else -> false
                    }
                }
            }
            if (!intercepted && listening) {
                val eventType = typeOf(ev)
                if (eventType != null) {
                    val payload = "{\"detail\":${motionJson(ev, eventType, densityOf(group), clock)}}"
                    if (host.emitter.jsonNow(group, "@touchintercept", payload, "CustomEvent", true)) {
                        intercepted = true
                    }
                }
            }
            if (ev.actionMasked == MotionEvent.ACTION_UP || ev.actionMasked == MotionEvent.ACTION_CANCEL) {
                activePointerId = MotionEvent.INVALID_POINTER_ID
            }
            return intercepted
        }
    }

    private val intercepts = WeakHashMap<ViewGroup, InterceptState>()

    private fun interceptOf(group: ViewGroup): InterceptState = intercepts.getOrPut(group) { InterceptState() }

    private fun refreshIntercept(group: ViewGroup) {
        val state = intercepts[group] ?: return
        val target = group as? TouchInterceptable
        if (state.needed()) {
            target?.touchInterceptHandler = state
        } else {
            target?.touchInterceptHandler = null
            intercepts.remove(group)
        }
    }

    // ---- Events ----

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        when (target) {
            is ViewGroup -> {
                if (type == "touchintercept") {
                    interceptOf(target).listening = on
                    refreshIntercept(target)
                    return true
                }
                if (subscribeView(target, type, on)) return true
            }
            is View -> if (subscribeView(target, type, on)) return true
            is NacreGestureDetector -> if (type in GestureListener.TYPES) {
                if (on) target.listener.subscribed += type else target.listener.subscribed -= type
                return true
            }
            is NacreScaleGestureDetector -> if (type in ScaleListener.TYPES) {
                if (on) target.listener.subscribed += type else target.listener.subscribed -= type
                return true
            }
        }
        return false
    }

    private fun subscribeView(target: View, type: String, on: Boolean): Boolean {
        if (type in TOUCH_TYPES) {
            val touch = touchOf(target)
            if (on) touch.types += type else touch.types -= type
            refresh(target)
            return true
        }
        if (type == "longclick") {
            // Answers "handled": the system vibrates as usual (governed by
            // isHapticFeedbackEnabled), and no click is sent after release.
            // setOnLongClickListener makes the view long-clickable whether or not null is
            // given; JS then resets it according to its value
            if (on) target.setOnLongClickListener { host.emitter.plain(it, "longclick"); true }
            else target.setOnLongClickListener(null)
            return true
        }
        return false
    }

    // ---- VelocityTracker: records passed by JS are rebuilt into MotionEvents ----

    // JS (packMotionEvent in 35-touch.js) has already converted and checked them: the type is one
    // of the four touch types, at least one finger, actionIndex in range, ids 0-31 without
    // duplicates, and every sample in history has the matching number of fingers. Coordinates are
    // dp and fed directly (so velocities come out in dp/s); times are converted back to
    // uptimeMillis
    private fun rebuild(raw: Any?): MotionEvent {
        val m = raw as? Map<*, *> ?: throw NacreTypeError("expected a MotionEvent")
        val pointers = m["pointers"] as? List<*> ?: throw NacreTypeError("MotionEvent.pointers must be an array")
        val count = pointers.size
        if (count == 0) throw NacreTypeError("MotionEvent has no pointers")
        val actionIndex = double(m["actionIndex"], "actionIndex").toInt()
        val masked = when (m["type"]) {
            "touchstart" -> if (count == 1) MotionEvent.ACTION_DOWN else MotionEvent.ACTION_POINTER_DOWN
            "touchmove" -> MotionEvent.ACTION_MOVE
            "touchend" -> if (count == 1) MotionEvent.ACTION_UP else MotionEvent.ACTION_POINTER_UP
            "touchcancel" -> MotionEvent.ACTION_CANCEL
            else -> throw NacreTypeError("MotionEvent type must be touchstart, touchmove, touchend or touchcancel")
        }
        val action = if (masked == MotionEvent.ACTION_POINTER_DOWN || masked == MotionEvent.ACTION_POINTER_UP) {
            masked or (actionIndex shl MotionEvent.ACTION_POINTER_INDEX_SHIFT)
        } else masked
        val properties = Array(count) { i ->
            val p = pointers[i] as? Map<*, *> ?: throw NacreTypeError("pointer $i must be an object")
            MotionEvent.PointerProperties().apply {
                id = double(p["id"], "pointer id").toInt()
                toolType = TOOL_TYPES.forArgument("toolType", p["toolType"])
            }
        }
        // Samples: first those in history, last the current one
        val samples = ArrayList<Pair<Long, Array<MotionEvent.PointerCoords>>>()
        for (h in m["history"] as? List<*> ?: emptyList<Any?>()) {
            val sample = h as? Map<*, *> ?: throw NacreTypeError("history entries must be objects")
            samples += clock.uptime(double(sample["eventTime"], "history eventTime")) to coordsOf(sample["pointers"], count)
        }
        samples += clock.uptime(double(m["eventTime"], "eventTime")) to coordsOf(pointers, count)
        val (firstTime, firstCoords) = samples[0]
        val event = MotionEvent.obtain(clock.uptime(double(m["downTime"], "downTime")), firstTime, action, count,
                                       properties, firstCoords, 0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0)
        for (i in 1 until samples.size) event.addBatch(samples[i].first, samples[i].second, 0)
        return event
    }

    private fun coordsOf(raw: Any?, count: Int): Array<MotionEvent.PointerCoords> {
        val list = raw as? List<*> ?: throw NacreTypeError("pointers must be an array")
        if (list.size != count) throw NacreTypeError("every history sample must have $count pointers")
        return Array(count) { i ->
            val p = list[i] as? Map<*, *> ?: throw NacreTypeError("pointer $i must be an object")
            MotionEvent.PointerCoords().apply {
                x = double(p["x"], "x").toFloat()
                y = double(p["y"], "y").toFloat()
                pressure = double(p["pressure"], "pressure").toFloat()
                size = double(p["size"], "size").toFloat()
                touchMajor = double(p["touchMajor"], "touchMajor").toFloat()
                touchMinor = double(p["touchMinor"], "touchMinor").toFloat()
                toolMajor = double(p["toolMajor"], "toolMajor").toFloat()
                toolMinor = double(p["toolMinor"], "toolMinor").toFloat()
                orientation = Math.toRadians(double(p["orientation"], "orientation")).toFloat()
            }
        }
    }

    // ---- Clock ----

    // performance.now() and SystemClock.uptimeMillis are the same clock (CLOCK_MONOTONIC) with
    // different zero points. The offset is measured by 35-touch.js at startup and passed here
    class Clock {
        var offsetMs = 0.0

        fun perf(uptimeMs: Long): Double = uptimeMs - offsetMs

        // Integer milliseconds for MotionEvent.obtain. What JS passes back is what was sent from
        // here, so adding the offset back gives exactly the original integer
        fun uptime(perfMs: Double): Long = Math.round(perfMs + offsetMs)
    }

    private val clock = Clock()

    // ---- Detectors ----

    // The interface a view uses to feed a detector: feed one event; returns whether any listener
    // called preventDefault() synchronously
    interface FedDetector {
        fun feed(event: MotionEvent): Boolean
        val listening: Boolean
        var onPreventDefault: ((MotionEvent?) -> Unit)?
    }

    private class NacreGestureDetector(context: Context, val listener: GestureListener) :
        GestureDetector(context, listener), FedDetector {
        override var onPreventDefault: ((MotionEvent?) -> Unit)? = null
        override fun feed(event: MotionEvent): Boolean = listener.feedStep(this, event) { onPreventDefault?.invoke(it) }
        override val listening: Boolean get() = listener.subscribed.isNotEmpty()
    }

    private class NacreScaleGestureDetector(context: Context, val listener: ScaleListener) :
        ScaleGestureDetector(context, listener), FedDetector {
        override var onPreventDefault: ((MotionEvent?) -> Unit)? = null
        override fun feed(event: MotionEvent): Boolean = listener.feedStep(this, event) { onPreventDefault?.invoke(it) }
        override val listening: Boolean get() = listener.subscribed.isNotEmpty()
    }

    // GestureDetector callbacks. The event needs a MotionEvent embedded in it, so the internal
    // event @gesture is sent synchronously and cancelably (a CustomEvent, whose detail holds the
    // record and the public event class name), and JS builds the public event from it and
    // dispatches it. Return value: whether JS listens to this event (only affects
    // GestureDetector.onTouchEvent's return value, which is not used here)
    private class GestureListener(
        private val emitter: NativeBridge.Emitter,
        private val clock: Clock,
        private val context: Context,
    ) : GestureDetector.OnGestureListener, GestureDetector.OnDoubleTapListener {

        lateinit var detector: NacreGestureDetector
        val subscribed = HashSet<String>()
        private var inStep = false
        private var preventedInStep = false
        private var asyncPreventHandler: ((MotionEvent?) -> Unit)? = null

        fun feedStep(gd: GestureDetector, event: MotionEvent, onPrevent: (MotionEvent?) -> Unit): Boolean {
            asyncPreventHandler = onPrevent
            inStep = true
            preventedInStep = false
            try {
                gd.onTouchEvent(event)
            } finally {
                inStep = false
            }
            return preventedInStep
        }

        private fun fire(type: String, eventClass: String, event: MotionEvent, extra: String = ""): Boolean {
            if (type !in subscribed) return false
            val density = densityOf(context)
            val detail = "{\"type\":\"$type\",\"eventClass\":\"$eventClass\"," +
                "\"motionEvent\":${motionJson(event, typeOf(event), density, clock)}$extra}"
            if (emitter.jsonNow(detector, "@gesture", "{\"detail\":$detail}", "CustomEvent", true)) {
                if (inStep) preventedInStep = true else asyncPreventHandler?.invoke(event)
            }
            return true
        }

        private fun pair(down: MotionEvent?, a: String, av: Double, b: String, bv: Double): String {
            val density = densityOf(context)
            return ",\"downEvent\":${down?.let { motionJson(it, typeOf(it), density, clock) } ?: "null"}" +
                ",\"$a\":${number(av)},\"$b\":${number(bv)}"
        }

        override fun onDown(e: MotionEvent) = fire("down", "GestureDetectorEvent", e)
        override fun onShowPress(e: MotionEvent) { fire("showpress", "GestureDetectorEvent", e) }
        override fun onSingleTapUp(e: MotionEvent) = fire("singletapup", "GestureDetectorEvent", e)
        // Java gives previous minus current; JS's deltaX is current minus previous (same direction
        // as the finger), converted to dp
        override fun onScroll(e1: MotionEvent?, e2: MotionEvent, distanceX: Float, distanceY: Float): Boolean {
            val density = densityOf(context)
            return fire("pan", "GestureDetectorPanEvent", e2,
                        pair(e1, "deltaX", -distanceX / density, "deltaY", -distanceY / density))
        }
        override fun onLongPress(e: MotionEvent) { fire("longpress", "GestureDetectorEvent", e) }
        // Velocity: pixels per second converted to dp/s
        override fun onFling(e1: MotionEvent?, e2: MotionEvent, velocityX: Float, velocityY: Float): Boolean {
            val density = densityOf(context)
            return fire("fling", "GestureDetectorFlingEvent", e2,
                        pair(e1, "velocityX", velocityX / density, "velocityY", velocityY / density))
        }
        override fun onSingleTapConfirmed(e: MotionEvent) = fire("singletapconfirmed", "GestureDetectorEvent", e)
        override fun onDoubleTap(e: MotionEvent) = fire("doubletap", "GestureDetectorEvent", e)
        override fun onDoubleTapEvent(e: MotionEvent) = fire("doubletapevent", "GestureDetectorEvent", e)

        companion object {
            val TYPES = setOf("down", "showpress", "singletapup", "pan", "longpress", "fling",
                              "singletapconfirmed", "doubletap", "doubletapevent")
        }
    }

    // ScaleGestureDetector callbacks. All three answer "yes": begin, and this step counts as
    // handled (the next scale factor is relative to this one). The detector's state moves on, so
    // the values are recorded into the event on the spot
    private class ScaleListener(
        private val emitter: NativeBridge.Emitter,
        private val clock: Clock,
        private val context: Context,
    ) : ScaleGestureDetector.OnScaleGestureListener {

        lateinit var detector: NacreScaleGestureDetector
        val subscribed = HashSet<String>()
        private var currentEvent: MotionEvent? = null
        private var preventedInStep = false
        private var asyncPreventHandler: ((MotionEvent?) -> Unit)? = null

        fun feedStep(sd: ScaleGestureDetector, event: MotionEvent, onPrevent: (MotionEvent?) -> Unit): Boolean {
            asyncPreventHandler = onPrevent
            currentEvent = event
            preventedInStep = false
            try {
                sd.onTouchEvent(event)
            } finally {
                currentEvent = null
            }
            return preventedInStep
        }

        private fun fire(type: String, d: ScaleGestureDetector) {
            if (type !in subscribed) return
            val density = densityOf(context)
            val json = JSONObject()
                .put("focusX", d.focusX / density)
                .put("focusY", d.focusY / density)
                .put("scaleFactor", num(d.scaleFactor))
                .put("currentSpan", d.currentSpan / density)
                .put("currentSpanX", d.currentSpanX / density)
                .put("currentSpanY", d.currentSpanY / density)
                .put("previousSpan", d.previousSpan / density)
                .put("previousSpanX", d.previousSpanX / density)
                .put("previousSpanY", d.previousSpanY / density)
                .put("timeDelta", d.timeDelta)
                .put("eventTime", clock.perf(d.eventTime))
            if (emitter.jsonNow(detector, type, json.toString(), "ScaleGestureEvent", true)) {
                if (currentEvent != null) preventedInStep = true else asyncPreventHandler?.invoke(null)
            }
        }

        override fun onScaleBegin(detector: ScaleGestureDetector): Boolean {
            fire("scalebegin", detector)
            return true
        }
        override fun onScale(detector: ScaleGestureDetector): Boolean {
            fire("scale", detector)
            return true
        }
        override fun onScaleEnd(detector: ScaleGestureDetector) { fire("scaleend", detector) }

        companion object {
            val TYPES = setOf("scalebegin", "scale", "scaleend")
        }
    }

    // VelocityTracker plus "which fingers have data": Java gives 0 for fingers without data, which
    // cannot be told apart from standing still; on the JS side no data is null. Java clears the
    // previous data itself on touch down, and this side clears along with it
    private class NacreVelocityTracker {
        val tracker: VelocityTracker = VelocityTracker.obtain()
        val seen = HashSet<Int>()

        fun add(event: MotionEvent) {
            if (event.actionMasked == MotionEvent.ACTION_DOWN) seen.clear()
            for (i in 0 until event.pointerCount) seen += event.getPointerId(i)
            tracker.addMovement(event)
        }

        fun velocity(id: Int?, max: Float?): String {
            if (seen.isEmpty() || (id != null && id !in seen)) return "null"
            tracker.computeCurrentVelocity(1000, max ?: Float.MAX_VALUE)
            val x = if (id == null) tracker.xVelocity else tracker.getXVelocity(id)
            val y = if (id == null) tracker.yVelocity else tracker.getYVelocity(id)
            return "{\"x\":${num(x)},\"y\":${num(y)}}"
        }

        fun clear() {
            tracker.clear()
            seen.clear()
        }
    }

    companion object {
        private val TOUCH_TYPES = setOf("touchstart", "touchmove", "touchend", "touchcancel")

        private const val INTERCEPT_NONE = 0
        private const val INTERCEPT_ALWAYS = 1
        private const val INTERCEPT_VERTICAL = 2
        private const val INTERCEPT_HORIZONTAL = 3
        private const val INTERCEPT_DRAG = 4

        private val INTERCEPT_MODES = EnumTable(
            "none" to INTERCEPT_NONE,
            "always" to INTERCEPT_ALWAYS,
            "vertical" to INTERCEPT_VERTICAL,
            "horizontal" to INTERCEPT_HORIZONTAL,
            "drag" to INTERCEPT_DRAG,
        )

        private val TOOL_TYPES = EnumTable(
            "unknown" to MotionEvent.TOOL_TYPE_UNKNOWN,
            "finger" to MotionEvent.TOOL_TYPE_FINGER,
            "stylus" to MotionEvent.TOOL_TYPE_STYLUS,
            "mouse" to MotionEvent.TOOL_TYPE_MOUSE,
            "eraser" to MotionEvent.TOOL_TYPE_ERASER)

        // Java floats in their shortest form (0.3f is written as 0.3, not 0.30000001192092896)
        private fun num(f: Float): Double = f.toString().toDouble()

        // How many pixels 1 dp is: the same number 10-view.js uses to convert view lengths
        // (ViewDomain's @metrics)
        private fun densityOf(context: Context): Double = num(context.resources.displayMetrics.density)
        private fun densityOf(view: View): Double = densityOf(view.context)

        private fun number(d: Double): String = if (d.isFinite()) JSONObject.numberToString(d) else "null"

        // Touch action -> event name. Other actions (hover, scroll wheel, mouse buttons) are not
        // touches and are not sent
        fun typeOf(event: MotionEvent): String? = when (event.actionMasked) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_POINTER_DOWN -> "touchstart"
            MotionEvent.ACTION_MOVE -> "touchmove"
            MotionEvent.ACTION_UP, MotionEvent.ACTION_POINTER_UP -> "touchend"
            MotionEvent.ACTION_CANCEL -> "touchcancel"
            else -> null
        }

        // Records a MotionEvent as JSON (the init of the MotionEvent event class). When type is not
        // null it is recorded too (the ones embedded in detector events need to know which kind
        // they are). Lengths are divided by the density, angles converted to degrees, times
        // converted to the performance.now() clock. For down and up, which finger it was is
        // recorded; other actions have no such value (null)
        fun motionJson(event: MotionEvent, type: String?, density: Double, clock: Clock): String {
            val masked = event.actionMasked
            val actionIndex: Any = when (masked) {
                MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP,
                MotionEvent.ACTION_POINTER_DOWN, MotionEvent.ACTION_POINTER_UP -> event.actionIndex
                else -> JSONObject.NULL
            }
            val out = JSONObject()
            if (type != null) out.put("type", type)
            out.put("actionIndex", actionIndex)
            out.put("downTime", clock.perf(event.downTime))
            out.put("eventTime", clock.perf(event.eventTime))
            val pointers = JSONArray()
            for (i in 0 until event.pointerCount) {
                pointers.put(JSONObject()
                    .put("id", event.getPointerId(i))
                    .put("x", event.getX(i) / density)
                    .put("y", event.getY(i) / density)
                    .put("screenX", event.getRawX(i) / density)
                    .put("screenY", event.getRawY(i) / density)
                    .put("pressure", num(event.getPressure(i)))
                    .put("size", num(event.getSize(i)))
                    .put("touchMajor", event.getTouchMajor(i) / density)
                    .put("touchMinor", event.getTouchMinor(i) / density)
                    .put("toolMajor", event.getToolMajor(i) / density)
                    .put("toolMinor", event.getToolMinor(i) / density)
                    .put("orientation", Math.toDegrees(event.getOrientation(i).toDouble()))
                    .put("toolType", TOOL_TYPES.name(event.getToolType(i)) ?: "unknown"))
            }
            out.put("pointers", pointers)
            val history = JSONArray()
            for (h in 0 until event.historySize) {
                val samples = JSONArray()
                for (i in 0 until event.pointerCount) {
                    samples.put(JSONObject()
                        .put("x", event.getHistoricalX(i, h) / density)
                        .put("y", event.getHistoricalY(i, h) / density)
                        .put("pressure", num(event.getHistoricalPressure(i, h)))
                        .put("size", num(event.getHistoricalSize(i, h)))
                        .put("touchMajor", event.getHistoricalTouchMajor(i, h) / density)
                        .put("touchMinor", event.getHistoricalTouchMinor(i, h) / density)
                        .put("toolMajor", event.getHistoricalToolMajor(i, h) / density)
                        .put("toolMinor", event.getHistoricalToolMinor(i, h) / density)
                        .put("orientation", Math.toDegrees(event.getHistoricalOrientation(i, h).toDouble())))
                }
                history.put(JSONObject().put("eventTime", clock.perf(event.getHistoricalEventTime(h))).put("pointers", samples))
            }
            out.put("history", history)
            return out.toString()
        }
    }
}
