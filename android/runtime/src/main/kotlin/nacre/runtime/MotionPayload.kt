// Encodes Android MotionEvent data into JSON with native px coordinates.
package nacre.runtime

import android.view.MotionEvent
import org.json.JSONArray
import org.json.JSONObject

internal object MotionPayload {

    data class Pointer(
        val id: Int,
        val x: Float,
        val y: Float,
        val screenX: Float,
        val screenY: Float,
        val pressure: Float,
        val size: Float,
        val touchMajor: Float,
        val touchMinor: Float,
        val toolMajor: Float,
        val toolMinor: Float,
        val orientation: Float,
        val toolType: String,
    )

    data class HistoricalSample(
        val eventTime: Long,
        val pointers: List<PointerCoords>,
    )

    data class PointerCoords(
        val x: Float,
        val y: Float,
        val pressure: Float,
        val size: Float,
        val touchMajor: Float,
        val touchMinor: Float,
        val toolMajor: Float,
        val toolMinor: Float,
        val orientation: Float,
    )

    fun toolTypeName(toolType: Int): String = when (toolType) {
        MotionEvent.TOOL_TYPE_FINGER -> "finger"
        MotionEvent.TOOL_TYPE_STYLUS -> "stylus"
        MotionEvent.TOOL_TYPE_MOUSE -> "mouse"
        MotionEvent.TOOL_TYPE_ERASER -> "eraser"
        else -> "unknown"
    }

    fun actionIndexForMasked(masked: Int, rawActionIndex: Int): Int? = when (masked) {
        MotionEvent.ACTION_DOWN,
        MotionEvent.ACTION_POINTER_DOWN,
        MotionEvent.ACTION_UP,
        MotionEvent.ACTION_POINTER_UP,
        -> rawActionIndex
        else -> null
    }

    fun fromMotionEvent(ev: MotionEvent, type: String? = null): String {
        val count = ev.pointerCount
        val pointers = ArrayList<Pointer>(count)
        for (i in 0 until count) {
            pointers += Pointer(
                id = ev.getPointerId(i),
                x = ev.getX(i),
                y = ev.getY(i),
                screenX = ev.getRawX(i),
                screenY = ev.getRawY(i),
                pressure = ev.getPressure(i),
                size = ev.getSize(i),
                touchMajor = ev.getTouchMajor(i),
                touchMinor = ev.getTouchMinor(i),
                toolMajor = ev.getToolMajor(i),
                toolMinor = ev.getToolMinor(i),
                orientation = ev.getOrientation(i),
                toolType = toolTypeName(ev.getToolType(i)),
            )
        }
        val historyCount = ev.historySize
        val history = ArrayList<HistoricalSample>(historyCount)
        for (h in 0 until historyCount) {
            val coords = ArrayList<PointerCoords>(count)
            for (i in 0 until count) {
                coords += PointerCoords(
                    x = ev.getHistoricalX(i, h),
                    y = ev.getHistoricalY(i, h),
                    pressure = ev.getHistoricalPressure(i, h),
                    size = ev.getHistoricalSize(i, h),
                    touchMajor = ev.getHistoricalTouchMajor(i, h),
                    touchMinor = ev.getHistoricalTouchMinor(i, h),
                    toolMajor = ev.getHistoricalToolMajor(i, h),
                    toolMinor = ev.getHistoricalToolMinor(i, h),
                    orientation = ev.getHistoricalOrientation(i, h),
                )
            }
            history += HistoricalSample(ev.getHistoricalEventTime(h), coords)
        }
        val masked = ev.actionMasked
        val actionIndex = actionIndexForMasked(masked, ev.actionIndex)
        return encode(actionIndex, ev.downTime, ev.eventTime, pointers, history, type)
    }

    fun encode(
        actionIndex: Int?,
        downTime: Long,
        eventTime: Long,
        pointers: List<Pointer>,
        history: List<HistoricalSample>,
        type: String? = null,
    ): String {
        val ptrArray = JSONArray()
        for (p in pointers) {
            ptrArray.put(
                JSONObject()
                    .put("id", p.id)
                    .put("x", finite(p.x))
                    .put("y", finite(p.y))
                    .put("screenX", finite(p.screenX))
                    .put("screenY", finite(p.screenY))
                    .put("pressure", finite(p.pressure))
                    .put("size", finite(p.size))
                    .put("touchMajor", finite(p.touchMajor))
                    .put("touchMinor", finite(p.touchMinor))
                    .put("toolMajor", finite(p.toolMajor))
                    .put("toolMinor", finite(p.toolMinor))
                    .put("orientation", finite(p.orientation))
                    .put("toolType", p.toolType),
            )
        }
        val histArray = JSONArray()
        for (h in history) {
            val hPtrs = JSONArray()
            for (c in h.pointers) {
                hPtrs.put(
                    JSONObject()
                        .put("x", finite(c.x))
                        .put("y", finite(c.y))
                        .put("pressure", finite(c.pressure))
                        .put("size", finite(c.size))
                        .put("touchMajor", finite(c.touchMajor))
                        .put("touchMinor", finite(c.touchMinor))
                        .put("toolMajor", finite(c.toolMajor))
                        .put("toolMinor", finite(c.toolMinor))
                        .put("orientation", finite(c.orientation)),
                )
            }
            histArray.put(
                JSONObject()
                    .put("eventTime", h.eventTime.toDouble())
                    .put("pointers", hPtrs),
            )
        }
        val out = JSONObject()
            .put("pointers", ptrArray)
            .put("actionIndex", actionIndex ?: JSONObject.NULL)
            .put("downTime", downTime.toDouble())
            .put("eventTime", eventTime.toDouble())
            .put("history", histArray)
        if (type != null) out.put("type", type)
        return out.toString()
    }

    private fun finite(v: Float): Double = if (v.isFinite()) v.toDouble() else 0.0
}
