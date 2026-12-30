// Lazy per-View native listener bridge for events exposed via C++ bindgen.
package nacre.runtime

import android.text.Editable
import android.text.TextWatcher
import android.view.MotionEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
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
        var hasScrollSlot = false
        var hasEditorActionSlot = false
        var hasInsetsSlot = false
        var recyclerScrollListener: RecyclerView.OnScrollListener? = null
        var textWatcher: TextWatcher? = null
        var layoutListener: View.OnLayoutChangeListener? = null
    }

    private val states = WeakHashMap<View, ViewState>()
    private val suppressedInputDepth = WeakHashMap<View, Int>()

    fun beginInputSuppression(view: View) {
        suppressedInputDepth[view] = (suppressedInputDepth[view] ?: 0) + 1
    }

    fun endInputSuppression(view: View) {
        val next = (suppressedInputDepth[view] ?: 0) - 1
        if (next > 0) suppressedInputDepth[view] = next else suppressedInputDepth.remove(view)
    }

    fun isInputSuppressed(view: View): Boolean = (suppressedInputDepth[view] ?: 0) > 0

    inline fun <T> runWithInputSuppressed(view: View, block: () -> T): T {
        beginInputSuppression(view)
        return try {
            block()
        } finally {
            endInputSuppression(view)
        }
    }

    fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (target !is View) return false
        if (type !in SUPPORTED) return false
        if (type == "touchintercept" && target !is TouchInterceptable) return false
        if (type in TEXT_VIEW_EVENTS && target !is TextView) return false
        if (type == "scrollstatechange" && target !is RecyclerView) return false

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

    internal fun handleTouchEvent(
        view: View,
        actionMasked: Int,
        payloadJson: String,
        fallbackTouch: () -> Boolean,
    ): Boolean {
        if (dispatchTouchJson(view, actionMasked, payloadJson)) return true
        val nativeHandled = fallbackTouch()
        return nativeHandled || actionMasked == MotionEvent.ACTION_DOWN
    }

    fun dispatchScrollNow(view: View, scrollX: Int, scrollY: Int, oldScrollX: Int, oldScrollY: Int): Boolean {
        val state = states[view] ?: return false
        if ("scroll" !in state.subscribed) return false
        val payload = JSONObject()
            .put("scrollX", scrollX)
            .put("scrollY", scrollY)
            .put("oldScrollX", oldScrollX)
            .put("oldScrollY", oldScrollY)
            .toString()
        return emitter.jsonNow(view, "scroll", payload, "ScrollEvent", false)
    }

    fun dispatchEditorActionForTest(target: Any, subscribed: Boolean, actionId: Int): Boolean {
        if (!subscribed) return false
        val payload = JSONObject().put("action", editorActionName(actionId)).toString()
        return emitter.jsonNow(target, "editoraction", payload, "EditorActionEvent", true)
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
            view.setOnTouchListener { v, ev ->
                val target = state.ref.get() ?: return@setOnTouchListener false
                handleTouchEvent(target, ev.actionMasked, MotionPayload.fromMotionEvent(ev)) {
                    v.onTouchEvent(ev)
                }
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
                        val realType = touchEventName(ev.actionMasked) ?: "touchintercept"
                        JSONObject().put("motionEvent", JSONObject(MotionPayload.fromMotionEvent(ev, realType))).toString()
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

        val wantScroll = "scroll" in state.subscribed
        val wantScrollState = "scrollstatechange" in state.subscribed
        if (view is RecyclerView) {
            if ((wantScroll || wantScrollState) && state.recyclerScrollListener == null) {
                val listener = object : RecyclerView.OnScrollListener() {
                    override fun onScrolled(rv: RecyclerView, dx: Int, dy: Int) {
                        val target = state.ref.get() ?: return
                        if ("scroll" in state.subscribed) {
                            val sx = rv.computeHorizontalScrollOffset()
                            val sy = rv.computeVerticalScrollOffset()
                            val payload = JSONObject()
                                .put("scrollX", sx)
                                .put("scrollY", sy)
                                .put("oldScrollX", sx - dx)
                                .put("oldScrollY", sy - dy)
                                .toString()
                            emitter.jsonNow(target, "scroll", payload, "ScrollEvent", false)
                        }
                    }

                    override fun onScrollStateChanged(rv: RecyclerView, newState: Int) {
                        val target = state.ref.get() ?: return
                        if ("scrollstatechange" in state.subscribed) {
                            val payload = JSONObject().put("state", scrollStateName(newState)).toString()
                            emitter.jsonNow(target, "scrollstatechange", payload, "ScrollStateEvent", false)
                        }
                    }
                }
                state.recyclerScrollListener = listener
                view.addOnScrollListener(listener)
            } else if (!wantScroll && !wantScrollState && state.recyclerScrollListener != null) {
                view.removeOnScrollListener(state.recyclerScrollListener!!)
                state.recyclerScrollListener = null
            }
        } else {
            if (wantScroll && !state.hasScrollSlot) {
                state.hasScrollSlot = true
                view.setOnScrollChangeListener { _, scrollX, scrollY, oldScrollX, oldScrollY ->
                    val target = state.ref.get() ?: return@setOnScrollChangeListener
                    dispatchScrollNow(target, scrollX, scrollY, oldScrollX, oldScrollY)
                }
            } else if (!wantScroll && state.hasScrollSlot) {
                state.hasScrollSlot = false
                view.setOnScrollChangeListener(null)
            }
        }

        if (view is TextView) {
            val wantInput = "input" in state.subscribed
            if (wantInput && state.textWatcher == null) {
                val watcher = object : TextWatcher {
                    override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
                    override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {}
                    override fun afterTextChanged(s: Editable?) {
                        val target = state.ref.get() ?: return
                        if ("input" !in state.subscribed || isInputSuppressed(target)) return
                        val json = JSONObject().put("text", s?.toString() ?: "").toString()
                        emitter.jsonNow(target, "input", json, "InputEvent", false)
                    }
                }
                state.textWatcher = watcher
                view.addTextChangedListener(watcher)
            } else if (!wantInput && state.textWatcher != null) {
                view.removeTextChangedListener(state.textWatcher)
                state.textWatcher = null
            }

            val wantEditorAction = "editoraction" in state.subscribed
            if (wantEditorAction && !state.hasEditorActionSlot) {
                state.hasEditorActionSlot = true
                view.setOnEditorActionListener { _, actionId, _ ->
                    val target = state.ref.get() ?: return@setOnEditorActionListener false
                    if ("editoraction" !in state.subscribed) return@setOnEditorActionListener false
                    val payload = JSONObject().put("action", editorActionName(actionId)).toString()
                    emitter.jsonNow(target, "editoraction", payload, "EditorActionEvent", true)
                }
            } else if (!wantEditorAction && state.hasEditorActionSlot) {
                state.hasEditorActionSlot = false
                view.setOnEditorActionListener(null)
            }
        }

        val wantInsets = "insetschange" in state.subscribed
        if (wantInsets && !state.hasInsetsSlot) {
            state.hasInsetsSlot = true
            view.setOnApplyWindowInsetsListener { v, insets ->
                val target = state.ref.get()
                if (target != null && "insetschange" in state.subscribed) {
                    emitter.obj(target, "insetschange", insets, "WindowInsetsEvent")
                }
                v.onApplyWindowInsets(insets)
            }
        } else if (!wantInsets && state.hasInsetsSlot) {
            state.hasInsetsSlot = false
            view.setOnApplyWindowInsetsListener(null)
        }
    }

    companion object {
        private val TOUCH_EVENTS = setOf("touchstart", "touchmove", "touchend", "touchcancel")
        private val TEXT_VIEW_EVENTS = setOf("input", "editoraction")
        private val SUPPORTED = setOf(
            "click", "longclick", "focus", "blur", "layout", "scroll", "scrollstatechange",
            "insetschange", "touchintercept",
        ) + TOUCH_EVENTS + TEXT_VIEW_EVENTS

        fun scrollStateName(state: Int): String = when (state) {
            RecyclerView.SCROLL_STATE_DRAGGING -> "dragging"
            RecyclerView.SCROLL_STATE_SETTLING -> "settling"
            else -> "idle"
        }

        fun editorActionName(actionId: Int): String = when (actionId and EditorInfo.IME_MASK_ACTION) {
            EditorInfo.IME_ACTION_DONE -> "done"
            EditorInfo.IME_ACTION_GO -> "go"
            EditorInfo.IME_ACTION_NEXT -> "next"
            EditorInfo.IME_ACTION_NONE -> "none"
            EditorInfo.IME_ACTION_PREVIOUS -> "previous"
            EditorInfo.IME_ACTION_SEARCH -> "search"
            EditorInfo.IME_ACTION_SEND -> "send"
            else -> "unspecified"
        }

        internal fun touchEventName(actionMasked: Int): String? = when (actionMasked) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_POINTER_DOWN -> "touchstart"
            MotionEvent.ACTION_MOVE -> "touchmove"
            MotionEvent.ACTION_UP, MotionEvent.ACTION_POINTER_UP -> "touchend"
            MotionEvent.ACTION_CANCEL -> "touchcancel"
            else -> null
        }
    }
}
