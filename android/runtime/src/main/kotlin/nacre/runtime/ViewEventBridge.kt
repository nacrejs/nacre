// Lazy per-View native listener bridge for events exposed via C++ bindgen.
package nacre.runtime

import android.view.MotionEvent
import android.view.View
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.util.WeakHashMap

internal class ViewEventBridge(
    private val emitter: NativeBridge.Emitter,
) {
    private class ViewState(view: View) {
        val ref = WeakReference(view)
        val subscribed = HashSet<String>()
        var hasClick = false
        var hasLongClick = false
        var hasFocusSlot = false
        var hasTouchSlot = false
        var hasIntercept = false
        var layoutListener: View.OnLayoutChangeListener? = null
    }

    private val states = WeakHashMap<View, ViewState>()

    fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (target !is View) return false
        if (type !in SUPPORTED) return false
        if (type == "touchintercept" && target !is TouchInterceptable) return false

        val state = if (on) {
            states.getOrPut(target) { ViewState(target) }
        } else {
            states[target] ?: return true
        }

        if (on) state.subscribed.add(type) else state.subscribed.remove(type)
        syncListeners(target, state)

        if (!on && state.subscribed.isEmpty()) {
            states.remove(target)
        }
        return true
    }

    fun dispatchTouchJson(view: View, actionMasked: Int, json: String): Boolean {
        val type = touchEventName(actionMasked) ?: return false
        val state = states[view] ?: return false
        if (type !in state.subscribed) return false
        return emitter.jsonNow(view, type, json, "MotionEvent", true)
    }

    private fun syncListeners(view: View, state: ViewState) {
        val wantClick = "click" in state.subscribed
        if (wantClick && !state.hasClick) {
            state.hasClick = true
            view.setOnClickListener {
                val target = state.ref.get() ?: return@setOnClickListener
                if ("click" in state.subscribed) emitter.plain(target, "click")
            }
        } else if (!wantClick && state.hasClick) {
            state.hasClick = false
            view.setOnClickListener(null)
        }

        val wantLongClick = "longclick" in state.subscribed
        if (wantLongClick && !state.hasLongClick) {
            state.hasLongClick = true
            view.setOnLongClickListener {
                val target = state.ref.get() ?: return@setOnLongClickListener false
                if ("longclick" in state.subscribed) {
                    emitter.jsonNow(target, "longclick", "{}", "Event", true)
                } else {
                    false
                }
            }
        } else if (!wantLongClick && state.hasLongClick) {
            state.hasLongClick = false
            view.setOnLongClickListener(null)
        }

        val wantFocus = "focus" in state.subscribed || "blur" in state.subscribed
        if (wantFocus && !state.hasFocusSlot) {
            state.hasFocusSlot = true
            view.setOnFocusChangeListener { _, hasFocus ->
                val target = state.ref.get() ?: return@setOnFocusChangeListener
                val ev = if (hasFocus) "focus" else "blur"
                if (ev in state.subscribed) emitter.plain(target, ev)
            }
        } else if (!wantFocus && state.hasFocusSlot) {
            state.hasFocusSlot = false
            view.setOnFocusChangeListener(null)
        }

        val wantTouch = TOUCH_EVENTS.any { it in state.subscribed }
        if (wantTouch && !state.hasTouchSlot) {
            state.hasTouchSlot = true
            view.setOnTouchListener { _, ev ->
                val target = state.ref.get() ?: return@setOnTouchListener false
                dispatchTouchJson(target, ev.actionMasked, MotionPayload.fromMotionEvent(ev))
            }
        } else if (!wantTouch && state.hasTouchSlot) {
            state.hasTouchSlot = false
            view.setOnTouchListener(null)
        }

        if (view is TouchInterceptable) {
            val wantIntercept = "touchintercept" in state.subscribed
            if (wantIntercept && !state.hasIntercept) {
                state.hasIntercept = true
                view.touchInterceptHandler = TouchInterceptHandler { ev, _, _ ->
                    val target = state.ref.get() ?: return@TouchInterceptHandler false
                    if ("touchintercept" !in state.subscribed) return@TouchInterceptHandler false
                    val payload = if (ev != null) {
                        JSONObject().put("motionEvent", JSONObject(MotionPayload.fromMotionEvent(ev))).toString()
                    } else {
                        "{}"
                    }
                    emitter.jsonNow(target, "touchintercept", payload, "TouchInterceptEvent", true)
                }
            } else if (!wantIntercept && state.hasIntercept) {
                state.hasIntercept = false
                view.touchInterceptHandler = null
            }
        }

        val wantLayout = "layout" in state.subscribed
        if (wantLayout && state.layoutListener == null) {
            val listener = View.OnLayoutChangeListener { _, _, _, _, _, _, _, _, _ ->
                val target = state.ref.get() ?: return@OnLayoutChangeListener
                if ("layout" in state.subscribed) emitter.plainNow(target, "layout")
            }
            state.layoutListener = listener
            view.addOnLayoutChangeListener(listener)
        } else if (!wantLayout && state.layoutListener != null) {
            view.removeOnLayoutChangeListener(state.layoutListener)
            state.layoutListener = null
        }
    }

    companion object {
        private val TOUCH_EVENTS = setOf("touchstart", "touchmove", "touchend", "touchcancel")
        private val SUPPORTED = setOf(
            "click", "longclick", "focus", "blur", "layout", "touchintercept",
        ) + TOUCH_EVENTS

        private fun touchEventName(actionMasked: Int): String? = when (actionMasked) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_POINTER_DOWN -> "touchstart"
            MotionEvent.ACTION_MOVE -> "touchmove"
            MotionEvent.ACTION_UP, MotionEvent.ACTION_POINTER_UP -> "touchend"
            MotionEvent.ACTION_CANCEL -> "touchcancel"
            else -> null
        }
    }
}
