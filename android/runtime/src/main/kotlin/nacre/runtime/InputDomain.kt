// The text input group: EditText (a NacreEditText is created when JS attaches it), and focus on
// View (focusable, isFocused, focus(), blur(), focus / blur events). The JS side is in
// builtin/parts/38-input.js.
//
// The View class is also registered by ViewDomain; it is registered again here (same JS class name)
// so that NativeBridge also asks this domain about its members.
//
// Following the general rules for binding classes: state is kept in JS, and when the view is
// attached JS sets it here in registration order. JS has already checked types, ranges, enum names
// and colors on the spot; this side only validates. Names starting with @ are internal to
// 38-input.js, not API.
package nacre.runtime

import android.app.Activity
import android.content.Context
import android.text.InputType
import android.view.KeyEvent
import android.view.View
import android.view.WindowInsets
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.TextView
import org.json.JSONObject
import java.util.WeakHashMap

internal class InputDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Activity::class.java to "Activity",
        View::class.java to "View",
        EditText::class.java to "EditText",
    )

    // ---- Enums ----

    // The four combinations the two focus switches can reach (Java's setFocusableInTouchMode(true)
    // also calls setFocusable(FOCUSABLE), and setFocusable(NOT_FOCUSABLE) also turns off the
    // touch-mode one)
    private val focusables = EnumTable(
        "auto" to FOCUS_AUTO,
        "notFocusable" to FOCUS_NONE,
        "focusable" to FOCUS_KEYS,
        "focusableInTouchMode" to FOCUS_TOUCH,
    )

    // InputType class plus variation (TYPE_CLASS_* | TYPE_*_VARIATION_* / the two number flags).
    // The text-class flags come from separate state
    private val inputTypes = EnumTable(
        "text" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_NORMAL),
        "uri" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI),
        "email" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS),
        "emailSubject" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_EMAIL_SUBJECT),
        "shortMessage" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_SHORT_MESSAGE),
        "longMessage" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_LONG_MESSAGE),
        "personName" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PERSON_NAME),
        "postalAddress" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_POSTAL_ADDRESS),
        "password" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD),
        "visiblePassword" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD),
        "webEditText" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_WEB_EDIT_TEXT),
        "filter" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_FILTER),
        "phonetic" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PHONETIC),
        "webEmail" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_WEB_EMAIL_ADDRESS),
        "webPassword" to (InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD),
        "number" to (InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_NORMAL),
        "signedNumber" to (InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_SIGNED),
        "decimal" to (InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_DECIMAL),
        "signedDecimal" to (InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_SIGNED or
            InputType.TYPE_NUMBER_FLAG_DECIMAL),
        "numberPassword" to (InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD),
        "phone" to InputType.TYPE_CLASS_PHONE,
        "datetime" to (InputType.TYPE_CLASS_DATETIME or InputType.TYPE_DATETIME_VARIATION_NORMAL),
        "date" to (InputType.TYPE_CLASS_DATETIME or InputType.TYPE_DATETIME_VARIATION_DATE),
        "time" to (InputType.TYPE_CLASS_DATETIME or InputType.TYPE_DATETIME_VARIATION_TIME),
        "none" to InputType.TYPE_NULL,
    )

    // Auto-capitalization for the text class
    private val capitalizations = EnumTable(
        "none" to 0,
        "characters" to InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS,
        "words" to InputType.TYPE_TEXT_FLAG_CAP_WORDS,
        "sentences" to InputType.TYPE_TEXT_FLAG_CAP_SENTENCES,
    )

    // EditorInfo.IME_ACTION_*
    private val imeActions = EnumTable(
        "unspecified" to EditorInfo.IME_ACTION_UNSPECIFIED,
        "none" to EditorInfo.IME_ACTION_NONE,
        "go" to EditorInfo.IME_ACTION_GO,
        "search" to EditorInfo.IME_ACTION_SEARCH,
        "send" to EditorInfo.IME_ACTION_SEND,
        "next" to EditorInfo.IME_ACTION_NEXT,
        "done" to EditorInfo.IME_ACTION_DONE,
        "previous" to EditorInfo.IME_ACTION_PREVIOUS,
    )

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "focusable" to focusables,
        "inputType" to inputTypes,
        "autoCapitalize" to capitalizations,
        "imeAction" to imeActions,
    )

    // ---- Reading arguments (JS has already converted them; this side only validates) ----

    private fun bool(value: Any?, where: String): Boolean =
        value as? Boolean ?: throw NacreTypeError("$where: expected a boolean")

    private fun int(value: Any?, where: String): Int {
        val n = value as? Double
        if (n == null || !n.isFinite() || n != Math.floor(n)) throw NacreTypeError("$where: expected an integer")
        return n.toInt()
    }

    // Colors: JS has already parsed the CSS notation into an unsigned ARGB number (0-0xFFFFFFFF)
    private fun color(value: Any?, where: String): Int {
        val n = value as? Double
        if (n == null || n < 0 || n > 0xFFFFFFFFL.toDouble() || n != Math.floor(n)) {
            throw NacreTypeError("$where: expected an ARGB color number")
        }
        return n.toLong().toInt()
    }

    // ---- Construction ----

    // Created by 10-view.js on attach: the first object among the arguments is the activity it is
    // attached to. No system default style (defStyleAttr = 0); as with TextView, the
    // state-dependent text color is fixed to its normal one. In the default style, "focusable when
    // tapped in touch mode" is behavior, not appearance, so it is restored (text fields are
    // tappable by default)
    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? {
        if (className != "EditText") return null
        val context = objects.getOrNull(0) as? Context
            ?: throw NacreTypeError("new $className: argument 1 must be a Context")
        return NacreEditText(context, editEvents).apply {
            setTextColor(currentTextColor)
            isFocusableInTouchMode = true
        }
    }

    private val editEvents = object : NacreEditText.Events {
        override fun beforeInput(view: NacreEditText, start: Int, end: Int, data: String, composing: Boolean): Boolean {
            val json = JSONObject().put("start", start).put("end", end).put("data", data)
                .put("isComposing", composing).toString()
            return !host.emitter.jsonNow(view, "beforeinput", json, "BeforeInputEvent", !composing)
        }
        override fun input(view: NacreEditText) = host.emitter.plain(view, "input")
        override fun selectionChange(view: NacreEditText) = host.emitter.plain(view, "selectionchange")
    }

    // ---- Reading ----

    override fun read(target: Any, name: String): String? = when {
        target is View && name == "isFocused" -> target.isFocused.toString()
        target is NacreEditText && name == "selection" ->
            "[${target.selectionStart.coerceAtLeast(0)},${target.selectionEnd.coerceAtLeast(0)}]"
        else -> null
    }

    // ---- Writing ----

    override fun write(target: Any, name: String, value: Any?): Boolean {
        if (target is View && name == "focusable") {
            when (focusables.forProperty(name, value)) {
                FOCUS_AUTO -> {
                    target.isFocusableInTouchMode = false
                    target.focusable = View.FOCUSABLE_AUTO
                }
                FOCUS_NONE -> target.focusable = View.NOT_FOCUSABLE
                FOCUS_KEYS -> {
                    target.isFocusableInTouchMode = false
                    target.focusable = View.FOCUSABLE
                }
                else -> target.isFocusableInTouchMode = true
            }
            return true
        }
        val edit = target as? NacreEditText ?: return false
        when (name) {
            "hint" -> {
                if (value != null && value !is String) throw NacreTypeError("hint: expected a string or null")
                edit.hint = value as String?
            }
            "hintTextColor" -> edit.setHintTextColor(color(value, name))
            "imeAction" -> {
                edit.imeOptions = imeActions.forProperty(name, value)
                // The keyboard reads the text field's settings only once, when it connects. If the
                // action key changes while connected (the field has focus and the keyboard is up),
                // the keyboard must re-read them, otherwise the key on the keyboard stays the old
                // one and pressing it reports the old action (tested by hand). setInputType does
                // this itself, setImeOptions does not (AOSP's TextView)
                val imm = edit.context.getSystemService(InputMethodManager::class.java)
                if (imm != null && imm.isActive(edit)) imm.restartInput(edit)
            }
            "maxLength" -> edit.maxLength = if (value == null) null else int(value, name).also {
                if (it < 0) throw NacreTypeError("maxLength: expected 0 or more")
            }
            "showSoftInputOnFocus" -> edit.showSoftInputOnFocus = bool(value, name)
            "isCursorVisible" -> edit.isCursorVisible = bool(value, name)
            else -> return false
        }
        return true
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        val view = target as? View ?: return null
        when (name) {
            "focus" -> {
                val got = view.requestFocus()
                // Taking focus from code does not make the system show the keyboard (only tapping
                // does): a text field shows it according to showSoftInputOnFocus
                if (got && view is EditText && view.showSoftInputOnFocus) {
                    view.windowInsetsController?.show(WindowInsets.Type.ime())
                }
                return got.toString()
            }
            "blur" -> {
                val focused = view.findFocus() ?: return "null"
                view.clearFocus()
                if (focused is EditText) view.windowInsetsController?.hide(WindowInsets.Type.ime())
                return "null"
            }
        }
        val edit = target as? NacreEditText ?: return null
        when (name) {
            "@select" -> edit.select(int(args.getOrNull(0), "selection.start"), int(args.getOrNull(1), "selection.end"))
            // [inputType, isMultiline, autoCapitalize, isAutoCorrectEnabled, isSuggestionsEnabled]
            // combined into Java's inputType
            "@inputType" -> {
                var type = inputTypes.forArgument("inputType", args.getOrNull(0))
                if (type and InputType.TYPE_MASK_CLASS == InputType.TYPE_CLASS_TEXT) {
                    val variation = type and InputType.TYPE_MASK_VARIATION
                    val password = variation == InputType.TYPE_TEXT_VARIATION_PASSWORD ||
                        variation == InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD ||
                        variation == InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD
                    if (bool(args.getOrNull(1), "isMultiline") && !password) type = type or InputType.TYPE_TEXT_FLAG_MULTI_LINE
                    type = type or capitalizations.forArgument("autoCapitalize", args.getOrNull(2))
                    if (bool(args.getOrNull(3), "isAutoCorrectEnabled")) type = type or InputType.TYPE_TEXT_FLAG_AUTO_CORRECT
                    if (!bool(args.getOrNull(4), "isSuggestionsEnabled")) type = type or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
                }
                edit.inputType = type
            }
            else -> return null
        }
        return "null"
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? = when {
        target is Activity && name == "@currentFocus" -> target.currentFocus
        target is View && name == "findFocus" -> target.findFocus()
        else -> NOT_MINE
    }

    // ---- Events ----

    // view -> subscribed focus / blur (weak references: the entry goes away when the view is
    // dropped, without keeping the view or the activity alive)
    private val focusWatch = WeakHashMap<View, MutableSet<String>>()
    private val focusListener = View.OnFocusChangeListener { v, has ->
        val type = if (has) "focus" else "blur"
        if (focusWatch[v]?.contains(type) == true) host.emitter.plain(v, type)
    }

    // The action key (or hardware Enter) was pressed. If a listener called preventDefault() on the
    // hardware Enter key down, Java asks again on key up: it is not dispatched again and the
    // key-down answer is used (only returning true leads to the key-up call). When the action key
    // is search / go / send or similar and the listener did not stop it, TextView sends an extra
    // Enter pair (with FLAG_EDITOR_ACTION), and that key down asks the listener again with the text
    // field's own action (AOSP's TextView.onEditorAction, doKeyDown). That is the same key press,
    // so it is not dispatched again and follows the first answer (not stopped): TextView goes on
    // with the default action, moving focus to the next field when single-line (tested by hand:
    // otherwise one press fires twice)
    private val editorActions = TextView.OnEditorActionListener { v, actionId, event ->
        if (event != null && event.action == KeyEvent.ACTION_UP) return@OnEditorActionListener true
        if (event != null && event.flags and KeyEvent.FLAG_EDITOR_ACTION != 0) return@OnEditorActionListener false
        val json = JSONObject().put("action", imeActions.name(actionId) ?: "unspecified").toString()
        host.emitter.jsonNow(v, "imeaction", json, "ImeActionEvent", true)
    }

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val view = target as? View ?: return false
        if (type == "focus" || type == "blur") {
            val types = focusWatch.getOrPut(view) { mutableSetOf() }
            if (on) types.add(type) else types.remove(type)
            if (types.isEmpty()) {
                focusWatch.remove(view)
                view.onFocusChangeListener = null
            } else {
                view.onFocusChangeListener = focusListener
            }
            return true
        }
        val edit = view as? NacreEditText ?: return false
        when (type) {
            "beforeinput" -> edit.wantsBeforeInput = on
            "input" -> edit.wantsInput = on
            "selectionchange" -> edit.wantsSelectionChange = on
            "imeaction" -> edit.setOnEditorActionListener(if (on) editorActions else null)
            else -> return false
        }
        return true
    }

    private companion object {
        const val FOCUS_AUTO = 0
        const val FOCUS_NONE = 1
        const val FOCUS_KEYS = 2
        const val FOCUS_TOUCH = 3
    }
}
