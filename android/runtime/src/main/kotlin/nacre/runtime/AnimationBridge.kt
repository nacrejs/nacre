// Native animation, interpolator helpers, requestAnimationFrame duration scale,
// View.animate(), ObjectAnimator lifecycle, and WindowInsetsAnimation relay.
package nacre.runtime

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.ArgbEvaluator
import android.animation.ObjectAnimator
import android.animation.PropertyValuesHolder
import android.animation.TimeInterpolator
import android.animation.ValueAnimator
import android.app.Activity
import android.app.Application
import android.database.ContentObserver
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.Property
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsAnimation
import android.view.WindowManager
import org.json.JSONArray
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.util.Collections
import java.util.IdentityHashMap
import java.util.WeakHashMap
import kotlin.math.roundToInt

internal object AnimationEnums {
    private val repeatModes = mapOf(
        "restart" to ValueAnimator.RESTART,
        "reverse" to ValueAnimator.REVERSE,
    )

    private val animatableProps = setOf(
        "alpha", "translationX", "translationY", "translationZ",
        "scaleX", "scaleY", "rotation", "rotationX", "rotationY",
        "elevation", "scrollX", "scrollY",
    )

    @Suppress("DEPRECATION")
    private val softInputModes = listOf(
        "unspecified" to WindowManager.LayoutParams.SOFT_INPUT_ADJUST_UNSPECIFIED,
        "resize" to WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE,
        "pan" to WindowManager.LayoutParams.SOFT_INPUT_ADJUST_PAN,
        "nothing" to WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING,
    )

    fun repeatModeCode(name: String): Int? = repeatModes[name]
    fun repeatModeName(code: Int): String = if (code == ValueAnimator.REVERSE) "reverse" else "restart"

    fun isAnimatableProperty(name: String): Boolean = name in animatableProps
    fun propertyChoices(): String = animatableProps.joinToString(" / ")

    fun softInputAdjustBits(name: String): Int? = softInputModes.firstOrNull { it.first == name }?.second
    fun softInputAdjustName(mode: Int): String {
        val masked = mode and WindowManager.LayoutParams.SOFT_INPUT_MASK_ADJUST
        return softInputModes.firstOrNull { it.second == masked }?.first ?: "unspecified"
    }
    fun softInputAdjustChoices(): String = softInputModes.joinToString(" / ") { it.first }
}

internal object CssColorHelper {
    private val NAMED = mapOf(
        "transparent" to 0x00000000,
        "black" to 0xff000000.toInt(),
        "white" to 0xffffffff.toInt(),
        "red" to 0xffff0000.toInt(),
        "green" to 0xff008000.toInt(),
        "blue" to 0xff0000ff.toInt(),
    )

    private val RGB_REGEX = Regex("""^rgba?\(\s*([^)]+)\s*\)$""", RegexOption.IGNORE_CASE)

    fun parse(raw: String): Int? {
        val s = raw.trim().lowercase()
        NAMED[s]?.let { return it }
        if (s.startsWith("#")) {
            val hex = s.substring(1)
            return when (hex.length) {
                3 -> {
                    val r = hex.substring(0, 1).repeat(2).toIntOrNull(16) ?: return null
                    val g = hex.substring(1, 2).repeat(2).toIntOrNull(16) ?: return null
                    val b = hex.substring(2, 3).repeat(2).toIntOrNull(16) ?: return null
                    (0xff shl 24) or (r shl 16) or (g shl 8) or b
                }
                6 -> {
                    val rgb = hex.toIntOrNull(16) ?: return null
                    (0xff shl 24) or rgb
                }
                8 -> {
                    val v = hex.toLongOrNull(16) ?: return null
                    // Interpret CSS 8-digit hex (#rrggbbaa) -> ARGB
                    val r = ((v ushr 24) and 0xff).toInt()
                    val g = ((v ushr 16) and 0xff).toInt()
                    val b = ((v ushr 8) and 0xff).toInt()
                    val a = (v and 0xff).toInt()
                    (a shl 24) or (r shl 16) or (g shl 8) or b
                }
                else -> null
            }
        }
        val m = RGB_REGEX.matchEntire(s) ?: return null
        val parts = m.groupValues[1].split(",").map { it.trim() }
        if (parts.size != 3 && parts.size != 4) return null
        val r = parts[0].toDoubleOrNull()?.roundToInt()?.coerceIn(0, 255) ?: return null
        val g = parts[1].toDoubleOrNull()?.roundToInt()?.coerceIn(0, 255) ?: return null
        val b = parts[2].toDoubleOrNull()?.roundToInt()?.coerceIn(0, 255) ?: return null
        val a = if (parts.size == 4) {
            val alpha = parts[3].toDoubleOrNull() ?: return null
            (alpha.coerceIn(0.0, 1.0) * 255.0).roundToInt().coerceIn(0, 255)
        } else {
            255
        }
        return (a shl 24) or (r shl 16) or (g shl 8) or b
    }

    fun format(argb: Int): String {
        val a = (argb ushr 24) and 0xff
        val r = (argb ushr 16) and 0xff
        val g = (argb ushr 8) and 0xff
        val b = argb and 0xff
        return if (a == 255) {
            "#%02x%02x%02x".format(r, g, b)
        } else {
            val alpha = (a / 255.0)
            "rgba($r, $g, $b, ${alpha.toBigDecimal().stripTrailingZeros().toPlainString()})"
        }
    }
}

internal class DurationScaleTracker(
    private val onChange: (Float) -> Unit,
) {
    private var lastScale = Float.NaN

    fun seed(scale: Float) {
        lastScale = scale
    }

    fun update(scale: Float): Boolean {
        if (scale == lastScale) return false
        lastScale = scale
        onChange(scale)
        return true
    }
}

internal class InsetsAnimationSubscriptionTracker(
    private val attach: (Any) -> Unit,
    private val detach: (Any) -> Unit,
) {
    private val subscribed = WeakHashMap<Any, MutableSet<String>>()

    fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (type !in INSET_ANIM_EVENTS) return false
        if (on) {
            val set = subscribed[target]
            if (set == null) {
                subscribed[target] = mutableSetOf(type)
                attach(target)
            } else {
                set.add(type)
            }
        } else {
            val set = subscribed[target] ?: return true
            set.remove(type)
            if (set.isEmpty()) {
                subscribed.remove(target)
                detach(target)
            }
        }
        return true
    }

    fun activeTypes(target: Any): Set<String> = subscribed[target].orEmpty()

    companion object {
        val INSET_ANIM_EVENTS = setOf(
            "windowinsetsanimationprepare",
            "windowinsetsanimationstart",
            "windowinsetsanimationprogress",
            "windowinsetsanimationend",
        )
    }
}

internal class ActivityAnimatorRegistry {
    private val tracked = WeakHashMap<Activity, MutableList<() -> Unit>>()

    fun track(activity: Activity, cancel: () -> Unit) {
        tracked.getOrPut(activity) { mutableListOf() }.add(cancel)
    }

    fun cancelAll(activity: Activity) {
        val callbacks = tracked.remove(activity) ?: return
        for (cancel in callbacks) cancel()
    }
}

internal class AnimatorBridge(
    private val app: Application,
    private val emitter: NativeBridge.Emitter,
    private val invokeCallback: (Int, String) -> Unit,
) {
    private val updateSubscribed = IdentityHashMap<ValueAnimator, Boolean>()
    private val argbAnimators = IdentityHashMap<ValueAnimator, Boolean>()
    private val updateListener = ValueAnimator.AnimatorUpdateListener { animator ->
        if (updateSubscribed.containsKey(animator)) {
            emitter.plain(animator, "update")
        }
    }

    private val attachedObjectAnimators = WeakHashMap<View, MutableSet<ObjectAnimator>>()
    private val viewAttachListeners = WeakHashMap<View, View.OnAttachStateChangeListener>()
    private val activityAnimators = ActivityAnimatorRegistry()

    private data class ViewAnimation(
        val id: Int,
        val view: View,
        val animator: ValueAnimator,
        val ends: MutableMap<String, Float>,
        val starts: MutableMap<String, Float>,
        val callbackId: Int,
        var settled: Boolean = false,
        var cancelled: Boolean = false,
    )

    private val activeViewAnimations = HashMap<Int, ViewAnimation>()
    private val propertyOwners = WeakHashMap<View, MutableMap<String, Int>>()

    private val floatProps: Map<String, Property<View, Float>> = mapOf(
        "alpha" to View.ALPHA,
        "translationX" to View.TRANSLATION_X,
        "translationY" to View.TRANSLATION_Y,
        "translationZ" to View.TRANSLATION_Z,
        "scaleX" to View.SCALE_X,
        "scaleY" to View.SCALE_Y,
        "rotation" to View.ROTATION,
        "rotationX" to View.ROTATION_X,
        "rotationY" to View.ROTATION_Y,
        "elevation" to object : Property<View, Float>(Float::class.java, "elevation") {
            override fun get(v: View): Float = v.elevation
            override fun set(v: View, value: Float) { v.elevation = value }
        },
    )

    private val intProps: Map<String, Property<View, Int>> = mapOf(
        "scrollX" to object : Property<View, Int>(Int::class.java, "scrollX") {
            override fun get(v: View): Int = v.scrollX
            override fun set(v: View, value: Int) { v.scrollX = value }
        },
        "scrollY" to object : Property<View, Int>(Int::class.java, "scrollY") {
            override fun get(v: View): Int = v.scrollY
            override fun set(v: View, value: Int) { v.scrollY = value }
        },
    )

    // ---- Animator & ValueAnimator & ObjectAnimator ----

    fun installAnimator(animator: ValueAnimator): ValueAnimator {
        animator.addListener(object : AnimatorListenerAdapter() {
            override fun onAnimationStart(animation: Animator) = emitter.plain(animator, "start")
            override fun onAnimationEnd(animation: Animator) = emitter.plain(animator, "end")
            override fun onAnimationCancel(animation: Animator) = emitter.plain(animator, "cancel")
            override fun onAnimationRepeat(animation: Animator) = emitter.plain(animator, "repeat")
        })
        animator.addPauseListener(object : Animator.AnimatorPauseListener {
            override fun onAnimationPause(animation: Animator) = emitter.plain(animator, "pause")
            override fun onAnimationResume(animation: Animator) = emitter.plain(animator, "resume")
        })
        return animator
    }

    fun subscribeAnimator(animator: ValueAnimator, type: String, on: Boolean): Boolean {
        if (type == "update") {
            if (on) {
                if (!updateSubscribed.containsKey(animator)) {
                    updateSubscribed[animator] = true
                    animator.addUpdateListener(updateListener)
                }
            } else {
                if (updateSubscribed.remove(animator) != null) {
                    animator.removeUpdateListener(updateListener)
                }
            }
            return true
        }
        return type in ANIMATOR_EVENTS
    }

    fun setFloatValues(animator: ValueAnimator, values: FloatArray) {
        argbAnimators.remove(animator)
        animator.setValues(PropertyValuesHolder.ofFloat("", *values))
    }

    fun setArgbValues(animator: ValueAnimator, colors: IntArray) {
        argbAnimators[animator] = true
        animator.setValues(PropertyValuesHolder.ofInt("", *colors))
        animator.setEvaluator(ArgbEvaluator())
    }

    fun configureObjectAnimator(
        oa: ObjectAnimator,
        view: View,
        propName: String,
        values: FloatArray,
    ) {
        oa.target = view
        val fProp = floatProps[propName]
        if (fProp != null) {
            oa.setValues(PropertyValuesHolder.ofFloat(fProp, *values))
        } else {
            val iProp = intProps[propName]
                ?: throw NacreTypeError("propertyName has no value \"$propName\"; expected one of: ${AnimationEnums.propertyChoices()}")
            val ints = IntArray(values.size) { values[it].roundToInt() }
            oa.setValues(PropertyValuesHolder.ofInt(iProp, *ints))
        }
        trackObjectAnimatorForView(view, oa)
    }

    fun releaseObjectAnimator(oa: ObjectAnimator) {
        oa.cancel()
        oa.target = null
    }

    fun animatedValueJson(animator: ValueAnimator): String {
        val raw = animator.animatedValue ?: return "null"
        if (argbAnimators.containsKey(animator) && raw is Int) {
            return JSONObject.quote(CssColorHelper.format(raw))
        }
        return when (raw) {
            is Float -> raw.toString().toDouble().let { if (it == 0.0) "0" else it.toString() }
            is Int -> raw.toString()
            is Number -> raw.toDouble().toString()
            else -> "null"
        }
    }

    private fun trackObjectAnimatorForView(view: View, oa: ObjectAnimator) {
        attachedObjectAnimators.getOrPut(view) { Collections.newSetFromMap(IdentityHashMap()) }.add(oa)
        (view.context as? Activity)?.let { act ->
            activityAnimators.track(act) {
                oa.cancel()
                oa.target = null
            }
        }
        ensureAttachListener(view)
    }

    fun cancelForActivity(activity: Activity) {
        activityAnimators.cancelAll(activity)
    }

    private fun ensureAttachListener(view: View) {
        if (viewAttachListeners.containsKey(view)) return
        val listener = object : View.OnAttachStateChangeListener {
            override fun onViewAttachedToWindow(v: View) {}
            override fun onViewDetachedFromWindow(v: View) {
                attachedObjectAnimators[v]?.toList()?.forEach { oa ->
                    if (oa.isStarted) oa.cancel()
                }
                val owners = propertyOwners[v]?.values?.toSet().orEmpty()
                for (id in owners) {
                    activeViewAnimations[id]?.animator?.cancel()
                }
            }
        }
        viewAttachListeners[view] = listener
        view.addOnAttachStateChangeListener(listener)
    }

    // ---- view.animate() ----

    fun startViewAnimation(
        view: View,
        id: Int,
        props: Array<String>,
        values: FloatArray,
        durationMs: Long,
        delayMs: Long,
        interpolator: TimeInterpolator?,
        callbackId: Int,
    ) {
        if (props.isEmpty()) {
            invokeCallback(callbackId, "[true]")
            return
        }
        ensureAttachListener(view)
        val owners = propertyOwners.getOrPut(view) { HashMap() }
        val ends = LinkedHashMap<String, Float>()
        for (i in props.indices) {
            val prop = props[i]
            val prevId = owners[prop]
            if (prevId != null && prevId != id) {
                activeViewAnimations[prevId]?.let { prev ->
                    prev.ends.remove(prop)
                    prev.starts.remove(prop)
                    if (prev.ends.isEmpty()) prev.animator.cancel()
                }
            }
            owners[prop] = id
            ends[prop] = values[i]
        }

        val va = ValueAnimator.ofFloat(0f, 1f)
        va.duration = durationMs
        va.startDelay = delayMs
        if (interpolator != null) va.interpolator = interpolator

        val entry = ViewAnimation(
            id = id,
            view = view,
            animator = va,
            ends = ends,
            starts = HashMap(),
            callbackId = callbackId,
        )
        activeViewAnimations[id] = entry
        (view.context as? Activity)?.let { act ->
            activityAnimators.track(act) { va.cancel() }
        }

        fun readViewProp(name: String): Float {
            floatProps[name]?.let { return it.get(view) }
            intProps[name]?.let { return it.get(view).toFloat() }
            return 0f
        }

        fun writeViewProp(name: String, v: Float) {
            floatProps[name]?.let { it.set(view, v); return }
            intProps[name]?.let { it.set(view, v.roundToInt()) }
        }

        va.addUpdateListener { anim ->
            val fraction = anim.animatedValue as Float
            if (entry.starts.isEmpty()) {
                for (prop in entry.ends.keys) entry.starts[prop] = readViewProp(prop)
            }
            for ((prop, endVal) in entry.ends) {
                val startVal = entry.starts[prop] ?: continue
                writeViewProp(prop, startVal + (endVal - startVal) * fraction)
            }
        }

        va.addListener(object : AnimatorListenerAdapter() {
            override fun onAnimationStart(animation: Animator) {
                if (entry.starts.isEmpty()) {
                    for (prop in entry.ends.keys) entry.starts[prop] = readViewProp(prop)
                }
            }

            override fun onAnimationCancel(animation: Animator) {
                entry.cancelled = true
            }

            override fun onAnimationEnd(animation: Animator) {
                activeViewAnimations.remove(id)
                for (prop in entry.ends.keys) {
                    if (owners[prop] == id) owners.remove(prop)
                }
                if (!entry.cancelled) {
                    val lastFraction = (va.interpolator?.getInterpolation(1f) ?: 1f)
                    for ((prop, endVal) in entry.ends) {
                        val startVal = entry.starts[prop] ?: endVal
                        writeViewProp(prop, startVal + (endVal - startVal) * lastFraction)
                    }
                }
                if (!entry.settled) {
                    entry.settled = true
                    invokeCallback(callbackId, "[${!entry.cancelled}]")
                }
            }
        })
        va.start()
    }

    fun cancelViewAnimation(id: Int) {
        activeViewAnimations[id]?.animator?.cancel()
    }

    // ---- Duration scale ----

    private val hasScaleApi = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
    private var scaleSubscribed = false
    private var scaleListener: Any? = null
    private val scaleTracker = DurationScaleTracker {
        if (scaleSubscribed) emitter.plain(app, "animatordurationscalechange")
    }

    fun durationScale(): Float =
        if (hasScaleApi) ValueAnimator.getDurationScale()
        else Settings.Global.getFloat(app.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f)

    fun subscribeDurationScale(on: Boolean) {
        if (scaleSubscribed == on) return
        if (on) {
            scaleTracker.seed(durationScale())
            scaleSubscribed = true
            if (hasScaleApi) {
                val listener = ValueAnimator.DurationScaleChangeListener { scaleTracker.update(it) }
                ValueAnimator.registerDurationScaleChangeListener(listener)
                scaleListener = listener
            } else {
                val observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
                    override fun onChange(selfChange: Boolean) {
                        scaleTracker.update(durationScale())
                    }
                }
                app.contentResolver.registerContentObserver(
                    Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE),
                    false,
                    observer,
                )
                scaleListener = observer
            }
        } else {
            val l = scaleListener
            if (hasScaleApi && l is ValueAnimator.DurationScaleChangeListener) {
                ValueAnimator.unregisterDurationScaleChangeListener(l)
            } else if (l is ContentObserver) {
                app.contentResolver.unregisterContentObserver(l)
            }
            scaleListener = null
        }
        scaleSubscribed = on
    }

    fun close() {
        subscribeDurationScale(false)
        for (entry in activeViewAnimations.values.toList()) {
            entry.animator.cancel()
        }
    }

    companion object {
        private val ANIMATOR_EVENTS = setOf("start", "end", "cancel", "repeat", "pause", "resume")
    }
}

internal class WindowInsetsAnimationRelay(
    private val invokeCallbackNow: (Int, String) -> Unit,
    private val releaseCallback: (Int) -> Unit,
) {
    private var nextAnimationId = 1
    private val callbacks = WeakHashMap<Activity, Relay>()
    private val callbackIds = WeakHashMap<Activity, Int>()
    private val progressInsets = WeakHashMap<Activity, WindowInsets>()

    fun setRelayCallback(activity: Activity, callbackId: Int) {
        val old = callbackIds.remove(activity)
        if (old != null && old > 0) releaseCallback(old)
        if (callbackId > 0) {
            callbackIds[activity] = callbackId
            val relay = Relay(activity, callbackId)
            callbacks[activity] = relay
            activity.window.decorView.setWindowInsetsAnimationCallback(relay)
        } else {
            callbacks.remove(activity)
            activity.window.decorView.setWindowInsetsAnimationCallback(null)
        }
    }

    fun consumeProgressInsets(activity: Activity): WindowInsets? =
        progressInsets.remove(activity)

    fun softInputAdjust(activity: Activity): String =
        AnimationEnums.softInputAdjustName(activity.window.attributes.softInputMode)

    fun setSoftInputAdjust(activity: Activity, name: String): String {
        val bits = AnimationEnums.softInputAdjustBits(name)
            ?: return "softInputAdjust has no value \"$name\"; expected one of: ${AnimationEnums.softInputAdjustChoices()}"
        val current = activity.window.attributes.softInputMode
        val preserved = current and WindowManager.LayoutParams.SOFT_INPUT_MASK_ADJUST.inv()
        activity.window.setSoftInputMode(preserved or bits)
        return ""
    }

    private inner class Relay(activity: Activity, private val cbId: Int) :
        WindowInsetsAnimation.Callback(DISPATCH_MODE_CONTINUE_ON_SUBTREE) {

        private val ref = WeakReference(activity)
        private val ids = IdentityHashMap<WindowInsetsAnimation, Int>()

        private fun identityJson(id: Int, a: WindowInsetsAnimation): JSONObject = JSONObject()
            .put("id", id)
            .put("typeMask", a.typeMask)
            .put("durationMillis", a.durationMillis)
            .put("fraction", num(a.fraction))
            .put("interpolatedFraction", num(a.interpolatedFraction))
            .put("alpha", num(a.alpha))

        private fun progressJson(id: Int, a: WindowInsetsAnimation): JSONObject = JSONObject()
            .put("id", id)
            .put("fraction", num(a.fraction))
            .put("interpolatedFraction", num(a.interpolatedFraction))
            .put("alpha", num(a.alpha))

        private fun emitSync(act: Activity, payload: JSONObject) {
            if (callbackIds[act] == cbId) {
                invokeCallbackNow(cbId, "[${payload}]")
            }
        }

        override fun onPrepare(animation: WindowInsetsAnimation) {
            val act = ref.get() ?: return
            val id = nextAnimationId++
            ids[animation] = id
            emitSync(act, JSONObject().put("phase", "prepare").put("animation", identityJson(id, animation)))
        }

        override fun onStart(
            animation: WindowInsetsAnimation,
            bounds: WindowInsetsAnimation.Bounds,
        ): WindowInsetsAnimation.Bounds {
            val act = ref.get() ?: return bounds
            val id = ids.getOrPut(animation) { nextAnimationId++ }
            val lower = bounds.lowerBound
            val upper = bounds.upperBound
            val anim = identityJson(id, animation)
                .put("lowerBound", JSONArray(listOf(lower.left, lower.top, lower.right, lower.bottom)))
                .put("upperBound", JSONArray(listOf(upper.left, upper.top, upper.right, upper.bottom)))
            emitSync(act, JSONObject().put("phase", "start").put("animation", anim))
            return bounds
        }

        override fun onProgress(
            insets: WindowInsets,
            runningAnimations: MutableList<WindowInsetsAnimation>,
        ): WindowInsets {
            val act = ref.get() ?: return insets
            val arr = JSONArray()
            for (anim in runningAnimations) {
                val id = ids[anim] ?: continue
                arr.put(progressJson(id, anim))
            }
            progressInsets[act] = insets
            try {
                emitSync(act, JSONObject().put("phase", "progress").put("animations", arr))
            } finally {
                progressInsets.remove(act)
            }
            return insets
        }

        override fun onEnd(animation: WindowInsetsAnimation) {
            val act = ref.get() ?: return
            val id = ids.remove(animation) ?: return
            emitSync(act, JSONObject().put("phase", "end").put("animation", identityJson(id, animation)))
        }

        private fun num(f: Float): Double = f.toString().toDouble()
    }
}
