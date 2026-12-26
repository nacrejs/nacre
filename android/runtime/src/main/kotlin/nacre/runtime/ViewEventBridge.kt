// Lazy per-View native listener bridge for events exposed via C++ bindgen.
package nacre.runtime

import android.view.View
import java.lang.ref.WeakReference
import java.util.WeakHashMap

internal class ViewEventBridge(
    private val emitter: NativeBridge.Emitter,
) {
    private class ViewState(view: View) {
        val ref = WeakReference(view)
        val subscribed = HashSet<String>()
        var hasClick = false
        var hasFocusSlot = false
        var layoutListener: View.OnLayoutChangeListener? = null
    }

    private val states = WeakHashMap<View, ViewState>()

    fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (target !is View) return false
        if (type !in SUPPORTED) return false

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
        private val SUPPORTED = setOf("click", "focus", "blur", "layout")
    }
}
