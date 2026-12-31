// VelocityTracker and ScaleGestureDetector gesture bridges.
package nacre.runtime

import android.app.Activity
import android.view.InputDevice
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.VelocityTracker
import org.json.JSONObject
import java.util.Collections
import java.util.WeakHashMap

internal class NacreScaleGestureDetector(
    activity: Activity,
    private val coordinator: GestureCoordinator,
) {
    val subscribed = HashSet<String>()

    val detector: ScaleGestureDetector = ScaleGestureDetector(
        activity,
        object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
            override fun onScaleBegin(detector: ScaleGestureDetector): Boolean =
                coordinator.dispatchScaleBegin(this@NacreScaleGestureDetector)

            override fun onScale(detector: ScaleGestureDetector): Boolean =
                coordinator.dispatchScale(this@NacreScaleGestureDetector)

            override fun onScaleEnd(detector: ScaleGestureDetector) =
                coordinator.dispatchScaleEnd(this@NacreScaleGestureDetector)
        },
    )
}

internal class GestureCoordinator(
    private val emitter: NativeBridge.Emitter,
) {
    private val recycledTrackers: MutableSet<Any> = Collections.newSetFromMap(WeakHashMap())

    // ---- VelocityTracker ----

    fun obtainVelocityTracker(): VelocityTracker = VelocityTracker.obtain()

    internal fun isTrackerActive(token: Any): Boolean = token !in recycledTrackers

    internal fun markRecycled(token: Any) {
        recycledTrackers.add(token)
    }

    internal fun ensureActive(token: Any, what: String) {
        if (token in recycledTrackers) {
            throw NacreTypeError("Failed to execute '$what' on 'VelocityTracker': tracker has already been recycled")
        }
    }

    internal fun validateComputeVelocityArgs(units: Int, maxVelocity: Float) {
        if (units <= 0) throw NacreRangeError("computeCurrentVelocity: units must be positive")
        if (!maxVelocity.isFinite() || maxVelocity <= 0f) {
            throw NacreRangeError("computeCurrentVelocity: maxVelocity must be a positive finite number")
        }
    }

    private fun requireActiveTracker(vt: VelocityTracker, what: String): VelocityTracker {
        ensureActive(vt, what)
        return vt
    }

    fun recycleVelocityTracker(vt: VelocityTracker) {
        if (!isTrackerActive(vt)) return
        markRecycled(vt)
        vt.recycle()
    }

    fun addMovement(vt: VelocityTracker, ev: MotionEvent) {
        requireActiveTracker(vt, "addMovement").addMovement(ev)
    }

    fun addMovementFromJson(vt: VelocityTracker, type: String, json: String) {
        requireActiveTracker(vt, "addMovement")
        val ev = buildMotionEvent(type, json)
        try {
            vt.addMovement(ev)
        } finally {
            ev.recycle()
        }
    }

    fun computeCurrentVelocity(vt: VelocityTracker, units: Int, maxVelocity: Float) {
        requireActiveTracker(vt, "computeCurrentVelocity")
        validateComputeVelocityArgs(units, maxVelocity)
        vt.computeCurrentVelocity(units, maxVelocity)
    }

    fun getXVelocity(vt: VelocityTracker, pointerId: Int): Float {
        requireActiveTracker(vt, "getXVelocity")
        return if (pointerId < 0) vt.xVelocity else vt.getXVelocity(pointerId)
    }

    fun getYVelocity(vt: VelocityTracker, pointerId: Int): Float {
        requireActiveTracker(vt, "getYVelocity")
        return if (pointerId < 0) vt.yVelocity else vt.getYVelocity(pointerId)
    }

    // ---- ScaleGestureDetector ----

    fun createScaleGestureDetector(activity: Activity): NacreScaleGestureDetector =
        NacreScaleGestureDetector(activity, this)

    internal fun subscribeSet(subscribed: MutableSet<String>, type: String, on: Boolean): Boolean {
        if (type !in SCALE_EVENTS) return false
        if (on) subscribed.add(type) else subscribed.remove(type)
        return true
    }

    internal fun emitScaleEvent(
        target: Any,
        subscribed: Set<String>,
        type: String,
        payloadJson: String,
        cancelable: Boolean,
    ): Boolean {
        if (type !in subscribed) return true
        val prevented = emitter.jsonNow(target, type, payloadJson, "ScaleGestureEvent", cancelable)
        return !prevented
    }

    fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (target !is NacreScaleGestureDetector) return false
        return subscribeSet(target.subscribed, type, on)
    }

    fun onTouchEventFromJson(holder: NacreScaleGestureDetector, type: String, json: String): Boolean {
        val ev = buildMotionEvent(type, json)
        return try {
            holder.detector.onTouchEvent(ev)
        } finally {
            ev.recycle()
        }
    }

    fun isScaleInProgress(holder: NacreScaleGestureDetector): Boolean = holder.detector.isInProgress

    fun dispatchScaleBegin(holder: NacreScaleGestureDetector): Boolean {
        if ("scalebegin" !in holder.subscribed) return true
        val prevented = emitter.jsonNow(holder, "scalebegin", scalePayload(holder), "ScaleGestureEvent", true)
        return !prevented
    }

    fun dispatchScale(holder: NacreScaleGestureDetector): Boolean {
        if ("scale" !in holder.subscribed) return true
        val prevented = emitter.jsonNow(holder, "scale", scalePayload(holder), "ScaleGestureEvent", true)
        return !prevented
    }

    fun dispatchScaleEnd(holder: NacreScaleGestureDetector) {
        if ("scaleend" !in holder.subscribed) return
        emitter.jsonNow(holder, "scaleend", scalePayload(holder), "ScaleGestureEvent", false)
    }

    fun dispatchScaleBeginForTest(holder: NacreScaleGestureDetector): Boolean = dispatchScaleBegin(holder)
    fun dispatchScaleForTest(holder: NacreScaleGestureDetector): Boolean = dispatchScale(holder)
    fun dispatchScaleEndForTest(holder: NacreScaleGestureDetector) = dispatchScaleEnd(holder)

    private fun scalePayload(holder: NacreScaleGestureDetector): String {
        val d = holder.detector
        return JSONObject()
            .put("scaleFactor", finite(d.scaleFactor))
            .put("focusX", finite(d.focusX))
            .put("focusY", finite(d.focusY))
            .put("currentSpan", finite(d.currentSpan))
            .put("previousSpan", finite(d.previousSpan))
            .put("currentSpanX", finite(d.currentSpanX))
            .put("currentSpanY", finite(d.currentSpanY))
            .put("previousSpanX", finite(d.previousSpanX))
            .put("previousSpanY", finite(d.previousSpanY))
            .put("eventTime", d.eventTime.toDouble())
            .put("timeDelta", d.timeDelta.toDouble())
            .put("isInProgress", d.isInProgress)
            .toString()
    }

    companion object {
        private val SCALE_EVENTS = setOf("scalebegin", "scale", "scaleend")

        private fun finite(v: Float): Double = if (v.isFinite()) v.toDouble() else 0.0

        private fun toolTypeCode(name: String): Int = when (name) {
            "finger" -> MotionEvent.TOOL_TYPE_FINGER
            "stylus" -> MotionEvent.TOOL_TYPE_STYLUS
            "mouse" -> MotionEvent.TOOL_TYPE_MOUSE
            "eraser" -> MotionEvent.TOOL_TYPE_ERASER
            else -> MotionEvent.TOOL_TYPE_UNKNOWN
        }

        internal fun buildMotionEvent(type: String, json: String): MotionEvent {
            val obj = JSONObject(json)
            val ptrArr = obj.optJSONArray("pointers")
            val count = if (ptrArr != null && ptrArr.length() > 0) ptrArr.length() else 1
            val props = Array(count) { i ->
                MotionEvent.PointerProperties().apply {
                    val p = ptrArr?.optJSONObject(i)
                    id = p?.optInt("id", i) ?: i
                    toolType = toolTypeCode(p?.optString("toolType", "finger") ?: "finger")
                }
            }
            val coords = Array(count) { i ->
                MotionEvent.PointerCoords().apply {
                    val p = ptrArr?.optJSONObject(i)
                    x = (p?.optDouble("x", 0.0) ?: 0.0).toFloat()
                    y = (p?.optDouble("y", 0.0) ?: 0.0).toFloat()
                    pressure = (p?.optDouble("pressure", 1.0) ?: 1.0).toFloat()
                    size = (p?.optDouble("size", 0.0) ?: 0.0).toFloat()
                    touchMajor = (p?.optDouble("touchMajor", 0.0) ?: 0.0).toFloat()
                    touchMinor = (p?.optDouble("touchMinor", 0.0) ?: 0.0).toFloat()
                    toolMajor = (p?.optDouble("toolMajor", 0.0) ?: 0.0).toFloat()
                    toolMinor = (p?.optDouble("toolMinor", 0.0) ?: 0.0).toFloat()
                    orientation = (p?.optDouble("orientation", 0.0) ?: 0.0).toFloat()
                }
            }
            val actionIndex = obj.optInt("actionIndex", 0).coerceIn(0, count - 1)
            val masked = when (type) {
                "touchstart" -> if (count > 1 && actionIndex > 0) MotionEvent.ACTION_POINTER_DOWN else MotionEvent.ACTION_DOWN
                "touchend" -> if (count > 1 && actionIndex > 0) MotionEvent.ACTION_POINTER_UP else MotionEvent.ACTION_UP
                "touchcancel" -> MotionEvent.ACTION_CANCEL
                else -> MotionEvent.ACTION_MOVE
            }
            val action = if (masked == MotionEvent.ACTION_POINTER_DOWN || masked == MotionEvent.ACTION_POINTER_UP) {
                masked or (actionIndex shl MotionEvent.ACTION_POINTER_INDEX_SHIFT)
            } else {
                masked
            }
            val downTime = obj.optDouble("downTime", 0.0).toLong()
            val eventTime = obj.optDouble("eventTime", 0.0).toLong()
            return MotionEvent.obtain(
                downTime,
                eventTime,
                action,
                count,
                props,
                coords,
                0,
                0,
                1f,
                1f,
                0,
                0,
                InputDevice.SOURCE_TOUCHSCREEN,
                0,
            )
        }
    }
}
