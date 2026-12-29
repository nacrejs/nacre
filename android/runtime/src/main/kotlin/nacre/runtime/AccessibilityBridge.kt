// AccessibilityManager, View accessibility semantics, and View.AccessibilityDelegate bridge.
package nacre.runtime

import android.annotation.SuppressLint
import android.app.Application
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction
import android.view.accessibility.AccessibilityNodeInfo.CollectionInfo
import android.view.accessibility.AccessibilityNodeInfo.CollectionItemInfo
import android.view.accessibility.AccessibilityNodeInfo.RangeInfo
import android.view.accessibility.AccessibilityNodeProvider
import androidx.annotation.RequiresApi
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.recyclerview.widget.RecyclerViewAccessibilityDelegate
import org.json.JSONArray
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.util.WeakHashMap
import kotlin.math.roundToInt

internal object AccessibilityBridge {
    private val ROLES = mapOf(
        "none" to "android.view.View",
        "button" to "android.widget.Button",
        "togglebutton" to "android.widget.ToggleButton",
        "checkbox" to "android.widget.CheckBox",
        "radio" to "android.widget.RadioButton",
        "switch" to "android.widget.Switch",
        "img" to "android.widget.ImageView",
        "textbox" to "android.widget.EditText",
        "slider" to "android.widget.SeekBar",
        "progressbar" to "android.widget.ProgressBar",
        "combobox" to "android.widget.Spinner",
        "spinbutton" to "android.widget.NumberPicker",
        "list" to "android.widget.ListView",
        "grid" to "android.widget.GridView",
        "tablist" to "android.widget.TabWidget",
        "pager" to "androidx.viewpager.widget.ViewPager",
        "scrollview" to "android.widget.ScrollView",
        "horizontalscrollview" to "android.widget.HorizontalScrollView",
    )

    private val ACTION_MIN_SDK = mapOf(
        "accessibilityFocus" to 30,
        "clearAccessibilityFocus" to 30,
        "clearFocus" to 30,
        "clearSelection" to 30,
        "click" to 30,
        "collapse" to 30,
        "contextClick" to 30,
        "copy" to 30,
        "cut" to 30,
        "dismiss" to 30,
        "expand" to 30,
        "focus" to 30,
        "hideTooltip" to 30,
        "imeEnter" to 30,
        "longClick" to 30,
        "moveWindow" to 30,
        "nextAtMovementGranularity" to 30,
        "nextHtmlElement" to 30,
        "pageDown" to 30,
        "pageLeft" to 30,
        "pageRight" to 30,
        "pageUp" to 30,
        "paste" to 30,
        "pressAndHold" to 30,
        "previousAtMovementGranularity" to 30,
        "previousHtmlElement" to 30,
        "scrollBackward" to 30,
        "scrollDown" to 30,
        "scrollForward" to 30,
        "scrollLeft" to 30,
        "scrollRight" to 30,
        "scrollToPosition" to 30,
        "scrollUp" to 30,
        "select" to 30,
        "setProgress" to 30,
        "setSelection" to 30,
        "setText" to 30,
        "showOnScreen" to 30,
        "showTooltip" to 30,
        "dragStart" to 32,
        "dragDrop" to 32,
        "dragCancel" to 32,
        "showTextSuggestions" to 33,
        "scrollInDirection" to 34,
    )

    data class ActionEntrySpec(
        val actionName: String?,
        val customName: String?,
        val label: String?,
        val remove: Boolean,
    )

    fun importanceCode(name: String): Int = when (name) {
        "auto" -> View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
        "yes" -> View.IMPORTANT_FOR_ACCESSIBILITY_YES
        "no" -> View.IMPORTANT_FOR_ACCESSIBILITY_NO
        "noHideDescendants" -> View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        else -> throw NacreTypeError("importantForAccessibility: invalid value '$name'")
    }

    fun importanceName(code: Int): String = when (code) {
        View.IMPORTANT_FOR_ACCESSIBILITY_YES -> "yes"
        View.IMPORTANT_FOR_ACCESSIBILITY_NO -> "no"
        View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS -> "noHideDescendants"
        else -> "auto"
    }

    fun liveRegionCode(name: String): Int = when (name) {
        "none" -> View.ACCESSIBILITY_LIVE_REGION_NONE
        "polite" -> View.ACCESSIBILITY_LIVE_REGION_POLITE
        "assertive" -> View.ACCESSIBILITY_LIVE_REGION_ASSERTIVE
        else -> throw NacreTypeError("accessibilityLiveRegion: invalid value '$name'")
    }

    fun liveRegionName(code: Int): String = when (code) {
        View.ACCESSIBILITY_LIVE_REGION_POLITE -> "polite"
        View.ACCESSIBILITY_LIVE_REGION_ASSERTIVE -> "assertive"
        else -> "none"
    }

    fun dataSensitiveCode(name: String): Int = when (name) {
        "auto" -> View.ACCESSIBILITY_DATA_SENSITIVE_AUTO
        "yes" -> View.ACCESSIBILITY_DATA_SENSITIVE_YES
        "no" -> View.ACCESSIBILITY_DATA_SENSITIVE_NO
        else -> throw NacreTypeError("accessibilityDataSensitive: invalid value '$name'")
    }

    fun dataSensitiveName(code: Int): String = when (code) {
        View.ACCESSIBILITY_DATA_SENSITIVE_YES -> "yes"
        View.ACCESSIBILITY_DATA_SENSITIVE_NO -> "no"
        else -> "auto"
    }

    fun contentFlags(names: List<String>): Int {
        var flags = 0
        for (n in names) {
            flags = flags or when (n) {
                "icons" -> AccessibilityManager.FLAG_CONTENT_ICONS
                "text" -> AccessibilityManager.FLAG_CONTENT_TEXT
                "controls" -> AccessibilityManager.FLAG_CONTENT_CONTROLS
                else -> throw NacreTypeError("accessibilityContent: invalid value '$n'")
            }
        }
        return flags
    }

    fun roleClassName(role: String?): String? {
        if (role == null) return null
        return ROLES[role] ?: throw NacreTypeError("accessibilityRole: invalid value '$role'")
    }

    fun roleKey(className: String?): String? = ROLES.entries.firstOrNull { it.value == className }?.key

    fun validateStandardActionName(name: String, sdkInt: Int): String {
        val min = ACTION_MIN_SDK[name] ?: throw NacreTypeError("accessibilityAction: invalid value '$name'")
        if (sdkInt < min) throw NacreTypeError("accessibilityAction: '$name' requires API $min")
        return name
    }

    fun allActionNamesForSdk(sdkInt: Int): List<String> =
        ACTION_MIN_SDK.filterValues { sdkInt >= it }.keys.toList()

    fun rangeTypeCode(name: String, sdkInt: Int): Int = when (name) {
        "int" -> RangeInfo.RANGE_TYPE_INT
        "float" -> RangeInfo.RANGE_TYPE_FLOAT
        "percent" -> RangeInfo.RANGE_TYPE_PERCENT
        "indeterminate" -> {
            if (sdkInt < 36) throw NacreTypeError("accessibilityRangeType: 'indeterminate' requires API 36")
            RangeInfo.RANGE_TYPE_INDETERMINATE
        }
        else -> throw NacreTypeError("accessibilityRangeType: invalid value '$name'")
    }

    fun rangeTypeName(code: Int): String = when (code) {
        RangeInfo.RANGE_TYPE_INT -> "int"
        RangeInfo.RANGE_TYPE_FLOAT -> "float"
        RangeInfo.RANGE_TYPE_INDETERMINATE -> "indeterminate"
        else -> "percent"
    }

    fun selectionModeCode(name: String): Int = when (name) {
        "none" -> CollectionInfo.SELECTION_MODE_NONE
        "single" -> CollectionInfo.SELECTION_MODE_SINGLE
        "multiple" -> CollectionInfo.SELECTION_MODE_MULTIPLE
        else -> throw NacreTypeError("accessibilitySelectionMode: invalid value '$name'")
    }

    fun selectionModeName(code: Int): String = when (code) {
        CollectionInfo.SELECTION_MODE_SINGLE -> "single"
        CollectionInfo.SELECTION_MODE_MULTIPLE -> "multiple"
        else -> "none"
    }

    fun sortDirectionCode(name: String): Int = when (name) {
        "none" -> CollectionItemInfo.SORT_DIRECTION_NONE
        "ascending" -> CollectionItemInfo.SORT_DIRECTION_ASCENDING
        "descending" -> CollectionItemInfo.SORT_DIRECTION_DESCENDING
        "other" -> CollectionItemInfo.SORT_DIRECTION_OTHER
        else -> throw NacreTypeError("accessibilitySortDirection: invalid value '$name'")
    }

    fun sortDirectionName(code: Int): String = when (code) {
        CollectionItemInfo.SORT_DIRECTION_ASCENDING -> "ascending"
        CollectionItemInfo.SORT_DIRECTION_DESCENDING -> "descending"
        CollectionItemInfo.SORT_DIRECTION_OTHER -> "other"
        else -> "none"
    }

    fun granularityCode(name: String): Int = when (name) {
        "character" -> AccessibilityNodeInfo.MOVEMENT_GRANULARITY_CHARACTER
        "word" -> AccessibilityNodeInfo.MOVEMENT_GRANULARITY_WORD
        "line" -> AccessibilityNodeInfo.MOVEMENT_GRANULARITY_LINE
        "paragraph" -> AccessibilityNodeInfo.MOVEMENT_GRANULARITY_PARAGRAPH
        "page" -> AccessibilityNodeInfo.MOVEMENT_GRANULARITY_PAGE
        else -> throw NacreTypeError("accessibilityMovementGranularity: invalid value '$name'")
    }

    fun granularityName(code: Int): String? = when (code) {
        AccessibilityNodeInfo.MOVEMENT_GRANULARITY_CHARACTER -> "character"
        AccessibilityNodeInfo.MOVEMENT_GRANULARITY_WORD -> "word"
        AccessibilityNodeInfo.MOVEMENT_GRANULARITY_LINE -> "line"
        AccessibilityNodeInfo.MOVEMENT_GRANULARITY_PARAGRAPH -> "paragraph"
        AccessibilityNodeInfo.MOVEMENT_GRANULARITY_PAGE -> "page"
        else -> null
    }

    fun directionCode(name: String): Int = when (name) {
        "backward" -> View.FOCUS_BACKWARD
        "forward" -> View.FOCUS_FORWARD
        "left" -> View.FOCUS_LEFT
        "up" -> View.FOCUS_UP
        "right" -> View.FOCUS_RIGHT
        "down" -> View.FOCUS_DOWN
        else -> throw NacreTypeError("accessibilityScrollDirection: invalid value '$name'")
    }

    fun directionName(code: Int): String? = when (code) {
        View.FOCUS_BACKWARD -> "backward"
        View.FOCUS_FORWARD -> "forward"
        View.FOCUS_LEFT -> "left"
        View.FOCUS_UP -> "up"
        View.FOCUS_RIGHT -> "right"
        View.FOCUS_DOWN -> "down"
        else -> null
    }

    fun parseActionEntries(json: String, sdkInt: Int = 36): List<ActionEntrySpec> {
        val arr = try {
            JSONArray(json)
        } catch (_: Exception) {
            throw NacreTypeError("accessibilityActions: expected an array")
        }
        val list = ArrayList<ActionEntrySpec>(arr.length())
        for (i in 0 until arr.length()) {
            val item = arr.optJSONObject(i) ?: throw NacreTypeError("accessibilityActions[$i]: expected an object")
            val kind = item.optString("kind", "")
            val label: String? = if (!item.has("label") || item.isNull("label")) null else item.optString("label")
            when (kind) {
                "action" -> {
                    val action = validateStandardActionName(item.optString("action", ""), sdkInt)
                    list.add(ActionEntrySpec(action, null, label, remove = false))
                }
                "remove" -> {
                    val action = validateStandardActionName(item.optString("action", ""), sdkInt)
                    list.add(ActionEntrySpec(action, null, null, remove = true))
                }
                "custom" -> {
                    val custom = item.optString("custom", "")
                    if (custom.isEmpty() || label.isNullOrEmpty()) {
                        throw NacreTypeError("accessibilityActions[$i]: custom action requires non-empty custom and label")
                    }
                    list.add(ActionEntrySpec(null, custom, label, remove = false))
                }
                else -> throw NacreTypeError("accessibilityActions[$i]: invalid entry kind '$kind'")
            }
        }
        return list
    }
}

internal class AccessibilityServices(
    private val app: Application,
    private val emitter: NativeBridge.Emitter,
) {
    val manager: AccessibilityManager by lazy(LazyThreadSafetyMode.NONE) {
        app.getSystemService(AccessibilityManager::class.java)
    }

    private val stateListener = AccessibilityManager.AccessibilityStateChangeListener {
        emitter.plain(manager, "enabledchange")
    }
    private val explorationListener = AccessibilityManager.TouchExplorationStateChangeListener {
        emitter.plain(manager, "touchexplorationenabledchange")
    }
    private var audioDescriptionListener: Any? = null
    private var highContrastListener: Any? = null

    fun isEnabled(): Boolean = manager.isEnabled

    fun isTouchExplorationEnabled(): Boolean = manager.isTouchExplorationEnabled

    fun getRecommendedTimeoutMillis(originalTimeout: Int, flags: List<String>): Int {
        if (originalTimeout < 0) throw NacreTypeError("getRecommendedTimeoutMillis: originalTimeout must be >= 0")
        return manager.getRecommendedTimeoutMillis(originalTimeout, AccessibilityBridge.contentFlags(flags))
    }

    fun interrupt() {
        if (manager.isEnabled) manager.interrupt()
    }

    fun focusColor(): Int =
        if (Build.VERSION.SDK_INT >= 31) manager.accessibilityFocusColor else 0

    fun focusStrokeWidth(): Int =
        if (Build.VERSION.SDK_INT >= 31) manager.accessibilityFocusStrokeWidth else 0

    fun isAudioDescriptionRequested(): Boolean =
        Build.VERSION.SDK_INT >= 33 && manager.isAudioDescriptionRequested

    fun isHighContrastTextEnabled(): Boolean =
        Build.VERSION.SDK_INT >= 36 && manager.isHighContrastTextEnabled

    fun subscribe(type: String, on: Boolean): Boolean {
        when (type) {
            "enabledchange" -> {
                if (on) manager.addAccessibilityStateChangeListener(stateListener)
                else manager.removeAccessibilityStateChangeListener(stateListener)
            }
            "touchexplorationenabledchange" -> {
                if (on) manager.addTouchExplorationStateChangeListener(explorationListener)
                else manager.removeTouchExplorationStateChangeListener(explorationListener)
            }
            "audiodescriptionrequestedchange" -> {
                if (Build.VERSION.SDK_INT < 33) return false
                subscribeAudioDescription(on)
            }
            "highcontrasttextenabledchange" -> {
                if (Build.VERSION.SDK_INT < 36) return false
                subscribeHighContrast(on)
            }
            else -> return false
        }
        return true
    }

    @RequiresApi(33)
    private fun subscribeAudioDescription(on: Boolean) {
        if (on) {
            if (audioDescriptionListener != null) return
            val l = AccessibilityManager.AudioDescriptionRequestedChangeListener {
                emitter.plain(manager, "audiodescriptionrequestedchange")
            }
            manager.addAudioDescriptionRequestedChangeListener(app.mainExecutor, l)
            audioDescriptionListener = l
        } else {
            val l = audioDescriptionListener as? AccessibilityManager.AudioDescriptionRequestedChangeListener ?: return
            manager.removeAudioDescriptionRequestedChangeListener(l)
            audioDescriptionListener = null
        }
    }

    @RequiresApi(36)
    private fun subscribeHighContrast(on: Boolean) {
        if (on) {
            if (highContrastListener != null) return
            val l = AccessibilityManager.HighContrastTextStateChangeListener {
                emitter.plain(manager, "highcontrasttextenabledchange")
            }
            manager.addHighContrastTextStateChangeListener(app.mainExecutor, l)
            highContrastListener = l
        } else {
            val l = highContrastListener as? AccessibilityManager.HighContrastTextStateChangeListener ?: return
            manager.removeHighContrastTextStateChangeListener(l)
            highContrastListener = null
        }
    }

    fun close() {
        try {
            val m = app.getSystemService(AccessibilityManager::class.java) ?: return
            m.removeAccessibilityStateChangeListener(stateListener)
            m.removeTouchExplorationStateChangeListener(explorationListener)
            if (Build.VERSION.SDK_INT >= 33) subscribeAudioDescription(false)
            if (Build.VERSION.SDK_INT >= 36) subscribeHighContrast(false)
        } catch (_: RuntimeException) {
            // Pure-JVM tests run with an unmocked Application stub.
        }
    }
}

internal class AccessibilityDelegateServices(
    private val emitter: NativeBridge.Emitter,
) {
    private val handler: Handler by lazy(LazyThreadSafetyMode.NONE) { Handler(Looper.getMainLooper()) }

    private val hasSortDirection: Boolean by lazy(LazyThreadSafetyMode.NONE) {
        Build.VERSION.SDK_INT >= 36 && Build.VERSION.SDK_INT_FULL >= 3600001
    }

    private fun actionForName(name: String): AccessibilityAction? = when (name) {
        "accessibilityFocus" -> AccessibilityAction.ACTION_ACCESSIBILITY_FOCUS
        "clearAccessibilityFocus" -> AccessibilityAction.ACTION_CLEAR_ACCESSIBILITY_FOCUS
        "clearFocus" -> AccessibilityAction.ACTION_CLEAR_FOCUS
        "clearSelection" -> AccessibilityAction.ACTION_CLEAR_SELECTION
        "click" -> AccessibilityAction.ACTION_CLICK
        "collapse" -> AccessibilityAction.ACTION_COLLAPSE
        "contextClick" -> AccessibilityAction.ACTION_CONTEXT_CLICK
        "copy" -> AccessibilityAction.ACTION_COPY
        "cut" -> AccessibilityAction.ACTION_CUT
        "dismiss" -> AccessibilityAction.ACTION_DISMISS
        "expand" -> AccessibilityAction.ACTION_EXPAND
        "focus" -> AccessibilityAction.ACTION_FOCUS
        "hideTooltip" -> AccessibilityAction.ACTION_HIDE_TOOLTIP
        "imeEnter" -> AccessibilityAction.ACTION_IME_ENTER
        "longClick" -> AccessibilityAction.ACTION_LONG_CLICK
        "moveWindow" -> AccessibilityAction.ACTION_MOVE_WINDOW
        "nextAtMovementGranularity" -> AccessibilityAction.ACTION_NEXT_AT_MOVEMENT_GRANULARITY
        "nextHtmlElement" -> AccessibilityAction.ACTION_NEXT_HTML_ELEMENT
        "pageDown" -> AccessibilityAction.ACTION_PAGE_DOWN
        "pageLeft" -> AccessibilityAction.ACTION_PAGE_LEFT
        "pageRight" -> AccessibilityAction.ACTION_PAGE_RIGHT
        "pageUp" -> AccessibilityAction.ACTION_PAGE_UP
        "paste" -> AccessibilityAction.ACTION_PASTE
        "pressAndHold" -> AccessibilityAction.ACTION_PRESS_AND_HOLD
        "previousAtMovementGranularity" -> AccessibilityAction.ACTION_PREVIOUS_AT_MOVEMENT_GRANULARITY
        "previousHtmlElement" -> AccessibilityAction.ACTION_PREVIOUS_HTML_ELEMENT
        "scrollBackward" -> AccessibilityAction.ACTION_SCROLL_BACKWARD
        "scrollDown" -> AccessibilityAction.ACTION_SCROLL_DOWN
        "scrollForward" -> AccessibilityAction.ACTION_SCROLL_FORWARD
        "scrollLeft" -> AccessibilityAction.ACTION_SCROLL_LEFT
        "scrollRight" -> AccessibilityAction.ACTION_SCROLL_RIGHT
        "scrollToPosition" -> AccessibilityAction.ACTION_SCROLL_TO_POSITION
        "scrollUp" -> AccessibilityAction.ACTION_SCROLL_UP
        "select" -> AccessibilityAction.ACTION_SELECT
        "setProgress" -> AccessibilityAction.ACTION_SET_PROGRESS
        "setSelection" -> AccessibilityAction.ACTION_SET_SELECTION
        "setText" -> AccessibilityAction.ACTION_SET_TEXT
        "showOnScreen" -> AccessibilityAction.ACTION_SHOW_ON_SCREEN
        "showTooltip" -> AccessibilityAction.ACTION_SHOW_TOOLTIP
        "dragStart" -> if (Build.VERSION.SDK_INT >= 32) AccessibilityAction.ACTION_DRAG_START else null
        "dragDrop" -> if (Build.VERSION.SDK_INT >= 32) AccessibilityAction.ACTION_DRAG_DROP else null
        "dragCancel" -> if (Build.VERSION.SDK_INT >= 32) AccessibilityAction.ACTION_DRAG_CANCEL else null
        "showTextSuggestions" -> if (Build.VERSION.SDK_INT >= 33) AccessibilityAction.ACTION_SHOW_TEXT_SUGGESTIONS else null
        "scrollInDirection" -> if (Build.VERSION.SDK_INT >= 34) AccessibilityAction.ACTION_SCROLL_IN_DIRECTION else null
        else -> null
    }

    private val idToActionName: Map<Int, String> by lazy(LazyThreadSafetyMode.NONE) {
        val out = HashMap<Int, String>()
        for (name in AccessibilityBridge.allActionNamesForSdk(Build.VERSION.SDK_INT)) {
            actionForName(name)?.let { out[it.id] = name }
        }
        out
    }

    private val scrollIds: Set<Int> by lazy(LazyThreadSafetyMode.NONE) {
        listOf(
            "scrollForward", "scrollBackward", "scrollUp", "scrollDown", "scrollLeft", "scrollRight",
            "pageUp", "pageDown", "pageLeft", "pageRight", "scrollToPosition", "scrollInDirection",
        ).mapNotNull { actionForName(it)?.id }.toSet()
    }

    // ---- View basic accessibility semantics ----

    private val explicitImportance = WeakHashMap<View, Int>()
    private val promotedFromAuto = WeakHashMap<View, Boolean>()
    private val dataSensitiveMap = WeakHashMap<View, Int>()
    private val labelForRefs = WeakHashMap<View, WeakReference<View>>()
    private val traversalBeforeRefs = WeakHashMap<View, WeakReference<View>>()
    private val traversalAfterRefs = WeakHashMap<View, WeakReference<View>>()

    private fun ensureViewId(target: View): Int {
        if (target.id == View.NO_ID) target.id = View.generateViewId()
        return target.id
    }

    private fun hasAnyName(view: View): Boolean =
        !view.contentDescription.isNullOrEmpty() ||
            !view.stateDescription.isNullOrEmpty() ||
            !view.accessibilityPaneTitle.isNullOrEmpty()

    private inline fun keepAndSyncImportance(view: View, update: () -> Unit) {
        val user = explicitImportance[view]
        val wasAuto = user == null || user == View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
        val before = view.importantForAccessibility
        update()
        if (!wasAuto) {
            view.importantForAccessibility = user!!
            return
        }
        if (view.importantForAccessibility != before) {
            view.importantForAccessibility = before
        }
        if (hasAnyName(view)) {
            if (view.importantForAccessibility == View.IMPORTANT_FOR_ACCESSIBILITY_AUTO) {
                view.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
                promotedFromAuto[view] = true
            }
        } else if (promotedFromAuto[view] == true) {
            promotedFromAuto.remove(view)
            view.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
        }
    }

    fun getContentDescription(view: View): String? = view.contentDescription?.toString()

    fun setContentDescription(view: View, text: String?) {
        keepAndSyncImportance(view) { view.contentDescription = text }
    }

    fun getStateDescription(view: View): String? = view.stateDescription?.toString()

    fun setStateDescription(view: View, text: String?) {
        keepAndSyncImportance(view) { view.stateDescription = text }
    }

    fun getTooltipText(view: View): String? = view.tooltipText?.toString()

    fun setTooltipText(view: View, text: String?) {
        view.tooltipText = text
    }

    fun getAccessibilityPaneTitle(view: View): String? = view.accessibilityPaneTitle?.toString()

    fun setAccessibilityPaneTitle(view: View, title: String?) {
        keepAndSyncImportance(view) { view.accessibilityPaneTitle = title }
    }

    fun getIsAccessibilityHeading(view: View): Boolean = view.isAccessibilityHeading

    fun setIsAccessibilityHeading(view: View, heading: Boolean) {
        view.isAccessibilityHeading = heading
    }

    fun getIsScreenReaderFocusable(view: View): Boolean = view.isScreenReaderFocusable

    fun setIsScreenReaderFocusable(view: View, focusable: Boolean) {
        view.isScreenReaderFocusable = focusable
    }

    fun getAccessibilityLiveRegion(view: View): String =
        AccessibilityBridge.liveRegionName(view.accessibilityLiveRegion)

    fun setAccessibilityLiveRegion(view: View, name: String): String = try {
        view.accessibilityLiveRegion = AccessibilityBridge.liveRegionCode(name)
        ""
    } catch (e: NacreTypeError) {
        e.message ?: "invalid accessibilityLiveRegion"
    }

    fun getImportantForAccessibility(view: View): String {
        val explicit = explicitImportance[view]
        if (explicit != null) return AccessibilityBridge.importanceName(explicit)
        if (promotedFromAuto[view] == true) return "auto"
        return AccessibilityBridge.importanceName(view.importantForAccessibility)
    }

    fun setImportantForAccessibility(view: View, name: String): String = try {
        val code = AccessibilityBridge.importanceCode(name)
        explicitImportance[view] = code
        if (code == View.IMPORTANT_FOR_ACCESSIBILITY_AUTO && hasAnyName(view)) {
            if (view.importantForAccessibility == View.IMPORTANT_FOR_ACCESSIBILITY_AUTO) {
                promotedFromAuto[view] = true
            }
            view.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
        } else {
            promotedFromAuto.remove(view)
            view.importantForAccessibility = code
        }
        ""
    } catch (e: NacreTypeError) {
        e.message ?: "invalid importantForAccessibility"
    }

    fun getAccessibilityDataSensitive(view: View): String =
        if (Build.VERSION.SDK_INT >= 34) {
            AccessibilityBridge.dataSensitiveName(dataSensitiveMap[view] ?: View.ACCESSIBILITY_DATA_SENSITIVE_AUTO)
        } else {
            "auto"
        }

    fun setAccessibilityDataSensitive(view: View, name: String): String {
        if (Build.VERSION.SDK_INT < 34) return ""
        return try {
            val code = AccessibilityBridge.dataSensitiveCode(name)
            dataSensitiveMap[view] = code
            view.setAccessibilityDataSensitive(code)
            ""
        } catch (e: NacreTypeError) {
            e.message ?: "invalid accessibilityDataSensitive"
        }
    }

    fun getLabelFor(view: View): View? = labelForRefs[view]?.get()

    fun setLabelFor(view: View, target: View?) {
        if (target == null) {
            labelForRefs.remove(view)
            view.labelFor = View.NO_ID
        } else {
            labelForRefs[view] = WeakReference(target)
            view.labelFor = ensureViewId(target)
        }
    }

    fun getTraversalBefore(view: View): View? = traversalBeforeRefs[view]?.get()

    fun setTraversalBefore(view: View, target: View?) {
        if (target == null) {
            traversalBeforeRefs.remove(view)
            view.accessibilityTraversalBefore = View.NO_ID
        } else {
            traversalBeforeRefs[view] = WeakReference(target)
            view.accessibilityTraversalBefore = ensureViewId(target)
        }
    }

    fun getTraversalAfter(view: View): View? = traversalAfterRefs[view]?.get()

    fun setTraversalAfter(view: View, target: View?) {
        if (target == null) {
            traversalAfterRefs.remove(view)
            view.accessibilityTraversalAfter = View.NO_ID
        } else {
            traversalAfterRefs[view] = WeakReference(target)
            view.accessibilityTraversalAfter = ensureViewId(target)
        }
    }

    // ---- AccessibilityDelegate node & actions state ----

    private class Entry(
        val actionName: String?,
        val action: AccessibilityAction?,
        val custom: String?,
        val label: String?,
        val remove: Boolean,
    )

    private class Range(val type: Int, val min: Float?, val max: Float?, val current: Float?)

    private class Collection(
        val rowCount: Int?,
        val columnCount: Int?,
        val hierarchical: Boolean,
        val selectionMode: Int,
        val itemCount: Int?,
        val importantItemCount: Int?,
    )

    private class Item(
        val rowIndex: Int,
        val rowSpan: Int,
        val columnIndex: Int,
        val columnSpan: Int,
        val rowTitle: String?,
        val columnTitle: String?,
        val sortDirection: Int?,
    )

    private class State {
        var role: String? = null
        var checked: Int? = null
        var entries: List<Entry> = emptyList()
        var roleDescription: String? = null
        var range: Range? = null
        var expanded: Int? = null
        var collection: Collection? = null
        var item: Item? = null
        var rangeSender: Runnable? = null
        var wantsAction = false
        var wantsFocus = false
        var wantsBlur = false
        var delegate: Delegate? = null
    }

    private val customIds = HashMap<String, Int>()
    private fun customId(name: String): Int = customIds.getOrPut(name) { CUSTOM_ID_BASE + customIds.size }
    private val states = WeakHashMap<View, State>()

    private fun ensure(view: View): State {
        val state = states.getOrPut(view) { State() }
        val current = view.accessibilityDelegate
        if (current != null && current === state.delegate) return state
        if (ViewCompat.getAccessibilityDelegate(view) is RecyclerViewAccessibilityDelegate.ItemDelegate) {
            return state
        }
        val d = Delegate(current, state)
        view.accessibilityDelegate = d
        state.delegate = d
        return state
    }

    private fun changed(view: View, type: Int = AccessibilityEvent.CONTENT_CHANGE_TYPE_UNDEFINED) {
        view.parent?.notifySubtreeAccessibilityStateChanged(view, view, type)
    }

    private inner class Delegate(
        private val inner: View.AccessibilityDelegate?,
        private val state: State,
    ) : View.AccessibilityDelegate() {
        override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
            if (inner != null) inner.onInitializeAccessibilityNodeInfo(host, info)
            else super.onInitializeAccessibilityNodeInfo(host, info)
            state.role?.let { info.className = it }
            state.checked?.let { checked ->
                info.isCheckable = true
                if (Build.VERSION.SDK_INT >= 36) info.setChecked(nodeChecked(checked))
                else setCheckedBefore36(info, checked == CHECKED_TRUE)
            }
            if (usesSwitchDefault(host, state)) {
                switchStateDescription(host, state.checked == CHECKED_TRUE)?.let { info.stateDescription = it }
            }
            state.roleDescription?.let { AccessibilityNodeInfoCompat.wrap(info).roleDescription = it }
            state.range?.let { info.rangeInfo = rangeInfo(it) }
            state.expanded?.let { if (Build.VERSION.SDK_INT >= 36) info.expandedState = it }
            state.collection?.let { info.collectionInfo = collectionInfo(it) }
            state.item?.let { info.collectionItemInfo = collectionItemInfo(host, it) }
            for (e in state.entries) {
                if (e.remove) {
                    e.action?.let { info.removeAction(it) }
                    continue
                }
                val id = e.action?.id ?: customId(e.custom!!)
                info.addAction(if (e.action != null && e.label == null) e.action else AccessibilityAction(id, e.label))
            }
            removeFlags(info)
        }

        private fun removeFlags(info: AccessibilityNodeInfo) {
            var scrollRemoved = false
            for (e in state.entries) {
                val id = e.action?.id ?: continue
                if (!e.remove) continue
                when (id) {
                    AccessibilityAction.ACTION_CLICK.id -> info.isClickable = false
                    AccessibilityAction.ACTION_LONG_CLICK.id -> info.isLongClickable = false
                    AccessibilityAction.ACTION_CONTEXT_CLICK.id -> info.isContextClickable = false
                    in scrollIds -> scrollRemoved = true
                }
            }
            if (scrollRemoved && info.actionList.none { it.id in scrollIds }) info.isScrollable = false
        }

        override fun onInitializeAccessibilityEvent(host: View, event: AccessibilityEvent) {
            if (inner != null) inner.onInitializeAccessibilityEvent(host, event)
            else super.onInitializeAccessibilityEvent(host, event)
            state.role?.let { event.className = it }
            state.checked?.let { event.isChecked = it == CHECKED_TRUE }
            val range = state.range
            if (range?.min != null && range.max != null && range.current != null) {
                event.itemCount = (range.max - range.min).roundToInt()
                event.currentItemIndex = (range.current - range.min).roundToInt()
            }
        }

        override fun sendAccessibilityEvent(host: View, eventType: Int) {
            if (eventType == AccessibilityEvent.TYPE_VIEW_CLICKED) {
                handler.post { forwardSend(host, eventType) }
                return
            }
            forwardSend(host, eventType)
        }

        private fun forwardSend(host: View, eventType: Int) {
            if (inner != null) inner.sendAccessibilityEvent(host, eventType)
            else super.sendAccessibilityEvent(host, eventType)
        }

        override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
            val custom = state.entries.firstOrNull { it.custom != null && customId(it.custom) == action }?.custom
            if (custom != null) {
                if (state.wantsAction) emitAction(host, null, custom, null)
                return true
            }
            if (state.wantsAction) {
                val name = idToActionName[action]
                if (name != null && emitAction(host, name, null, argumentsOf(name, args))) return true
            }
            return if (inner != null) inner.performAccessibilityAction(host, action, args)
            else super.performAccessibilityAction(host, action, args)
        }

        override fun sendAccessibilityEventUnchecked(host: View, event: AccessibilityEvent) {
            when (event.eventType) {
                AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED ->
                    if (state.wantsFocus) emitter.plain(host, "accessibilityfocus")
                AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED ->
                    if (state.wantsBlur) emitter.plain(host, "accessibilityblur")
            }
            if (inner != null) inner.sendAccessibilityEventUnchecked(host, event)
            else super.sendAccessibilityEventUnchecked(host, event)
        }

        override fun dispatchPopulateAccessibilityEvent(host: View, event: AccessibilityEvent): Boolean =
            inner?.dispatchPopulateAccessibilityEvent(host, event) ?: super.dispatchPopulateAccessibilityEvent(host, event)

        override fun onPopulateAccessibilityEvent(host: View, event: AccessibilityEvent) {
            if (inner != null) inner.onPopulateAccessibilityEvent(host, event)
            else super.onPopulateAccessibilityEvent(host, event)
        }

        override fun onRequestSendAccessibilityEvent(host: ViewGroup, child: View, event: AccessibilityEvent): Boolean =
            inner?.onRequestSendAccessibilityEvent(host, child, event) ?: super.onRequestSendAccessibilityEvent(host, child, event)

        override fun getAccessibilityNodeProvider(host: View): AccessibilityNodeProvider? =
            if (inner != null) inner.getAccessibilityNodeProvider(host) else super.getAccessibilityNodeProvider(host)

        override fun addExtraDataToAccessibilityNodeInfo(
            host: View,
            info: AccessibilityNodeInfo,
            extraDataKey: String,
            arguments: Bundle?,
        ) {
            if (inner != null) inner.addExtraDataToAccessibilityNodeInfo(host, info, extraDataKey, arguments)
            else super.addExtraDataToAccessibilityNodeInfo(host, info, extraDataKey, arguments)
        }
    }

    private fun emitAction(view: View, action: String?, custom: String?, arguments: JSONObject?): Boolean {
        val json = JSONObject()
        if (action != null) json.put("action", action) else json.put("custom", custom)
        if (arguments != null) json.put("arguments", arguments)
        return emitter.jsonNow(view, "accessibilityaction", json.toString(), "AccessibilityActionEvent", action != null)
    }

    private val scrollAmountKeys = listOf(
        AccessibilityNodeInfo.ACTION_ARGUMENT_SCROLL_AMOUNT_FLOAT,
        AccessibilityNodeInfoCompat.ACTION_ARGUMENT_SCROLL_AMOUNT_FLOAT,
    )
    private val scrollAmountActions =
        setOf("scrollForward", "scrollBackward", "scrollUp", "scrollDown", "scrollLeft", "scrollRight")

    private fun bundleOf(name: String, args: JSONObject): Bundle? {
        val b = Bundle()
        fun has(key: String) = args.has(key) && !args.isNull(key)
        when (name) {
            "setText" -> b.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, args.getString("text"))
            "setSelection" -> if (has("start")) {
                b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_START_INT, args.getInt("start"))
                b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_END_INT, args.getInt("end"))
            }
            "setProgress" -> b.putFloat(AccessibilityNodeInfo.ACTION_ARGUMENT_PROGRESS_VALUE, args.getDouble("value").toFloat())
            "scrollToPosition" -> {
                b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_ROW_INT, args.getInt("row"))
                if (has("column")) b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_COLUMN_INT, args.getInt("column"))
            }
            "moveWindow" -> {
                // Native physical px across the C++ bindgen surface.
                b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_MOVE_WINDOW_X, args.getDouble("x").roundToInt())
                b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_MOVE_WINDOW_Y, args.getDouble("y").roundToInt())
            }
            "nextAtMovementGranularity", "previousAtMovementGranularity" -> {
                b.putInt(
                    AccessibilityNodeInfo.ACTION_ARGUMENT_MOVEMENT_GRANULARITY_INT,
                    AccessibilityBridge.granularityCode(args.getString("granularity")),
                )
                b.putBoolean(AccessibilityNodeInfo.ACTION_ARGUMENT_EXTEND_SELECTION_BOOLEAN, args.optBoolean("extendSelection"))
            }
            "nextHtmlElement", "previousHtmlElement" ->
                b.putString(AccessibilityNodeInfo.ACTION_ARGUMENT_HTML_ELEMENT_STRING, args.getString("element"))
            "scrollInDirection" -> b.putInt(
                AccessibilityNodeInfo.ACTION_ARGUMENT_DIRECTION_INT,
                AccessibilityBridge.directionCode(args.getString("direction")),
            )
            "pressAndHold" -> if (has("duration")) {
                b.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_PRESS_AND_HOLD_DURATION_MILLIS_INT, args.getInt("duration"))
            }
            in scrollAmountActions -> if (Build.VERSION.SDK_INT >= 35 && has("amount")) {
                for (key in scrollAmountKeys) b.putFloat(key, args.getDouble("amount").toFloat())
            }
        }
        return if (b.isEmpty) null else b
    }

    private fun argumentsOf(name: String, args: Bundle?): JSONObject? {
        val b = args ?: Bundle.EMPTY
        fun int(key: String): Any = if (b.containsKey(key)) b.getInt(key) else JSONObject.NULL
        fun float(key: String): Any {
            if (!b.containsKey(key)) return JSONObject.NULL
            val v = b.getFloat(key).toDouble()
            return if (v.isFinite()) v else JSONObject.NULL
        }
        return when (name) {
            "setText" -> JSONObject().put(
                "text",
                b.getCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE)?.toString() ?: "",
            )
            "setSelection" -> {
                val start = b.getInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_START_INT, -1)
                val end = b.getInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_END_INT, -1)
                JSONObject()
                    .put("start", if (start >= 0) start else JSONObject.NULL)
                    .put("end", if (end >= 0) end else JSONObject.NULL)
            }
            "setProgress" -> JSONObject().put("value", float(AccessibilityNodeInfo.ACTION_ARGUMENT_PROGRESS_VALUE))
            "scrollToPosition" -> JSONObject()
                .put("row", int(AccessibilityNodeInfo.ACTION_ARGUMENT_ROW_INT))
                .put("column", int(AccessibilityNodeInfo.ACTION_ARGUMENT_COLUMN_INT))
            "moveWindow" -> JSONObject()
                .put("x", int(AccessibilityNodeInfo.ACTION_ARGUMENT_MOVE_WINDOW_X))
                .put("y", int(AccessibilityNodeInfo.ACTION_ARGUMENT_MOVE_WINDOW_Y))
            "nextAtMovementGranularity", "previousAtMovementGranularity" -> JSONObject()
                .put(
                    "granularity",
                    AccessibilityBridge.granularityName(b.getInt(AccessibilityNodeInfo.ACTION_ARGUMENT_MOVEMENT_GRANULARITY_INT))
                        ?: JSONObject.NULL,
                )
                .put("extendSelection", b.getBoolean(AccessibilityNodeInfo.ACTION_ARGUMENT_EXTEND_SELECTION_BOOLEAN))
            "nextHtmlElement", "previousHtmlElement" ->
                JSONObject().put("element", b.getString(AccessibilityNodeInfo.ACTION_ARGUMENT_HTML_ELEMENT_STRING) ?: JSONObject.NULL)
            "scrollInDirection" -> JSONObject()
                .put(
                    "direction",
                    AccessibilityBridge.directionName(b.getInt(AccessibilityNodeInfo.ACTION_ARGUMENT_DIRECTION_INT))
                        ?: JSONObject.NULL,
                )
            "pressAndHold" -> JSONObject().put(
                "duration",
                int(AccessibilityNodeInfo.ACTION_ARGUMENT_PRESS_AND_HOLD_DURATION_MILLIS_INT),
            )
            in scrollAmountActions -> if (Build.VERSION.SDK_INT < 35) null else JSONObject().put(
                "amount",
                scrollAmountKeys.firstOrNull { b.containsKey(it) }?.let(::float) ?: JSONObject.NULL,
            )
            else -> null
        }
    }

    private fun rangeInfo(r: Range): RangeInfo =
        if (Build.VERSION.SDK_INT >= 36 && r.type == RangeInfo.RANGE_TYPE_INDETERMINATE) RangeInfo.INDETERMINATE
        else RangeInfo(r.type, r.min ?: Float.NEGATIVE_INFINITY, r.max ?: Float.POSITIVE_INFINITY, r.current ?: 0f)

    private fun collectionInfo(c: Collection): CollectionInfo {
        val rows = c.rowCount ?: CollectionInfo.UNDEFINED
        val columns = c.columnCount ?: CollectionInfo.UNDEFINED
        if (Build.VERSION.SDK_INT < 35) {
            @Suppress("DEPRECATION")
            return CollectionInfo(rows, columns, c.hierarchical, c.selectionMode)
        }
        val b = CollectionInfo.Builder()
            .setRowCount(rows)
            .setColumnCount(columns)
            .setHierarchical(c.hierarchical)
            .setSelectionMode(c.selectionMode)
        c.itemCount?.let { b.setItemCount(it) }
        c.importantItemCount?.let { b.setImportantForAccessibilityItemCount(it) }
        return b.build()
    }

    private fun collectionItemInfo(view: View, i: Item): CollectionItemInfo {
        val builder = CollectionItemInfo.Builder()
            .setRowIndex(i.rowIndex)
            .setRowSpan(i.rowSpan)
            .setColumnIndex(i.columnIndex)
            .setColumnSpan(i.columnSpan)
            .setRowTitle(i.rowTitle)
            .setColumnTitle(i.columnTitle)
            .setHeading(view.isAccessibilityHeading)
            .setSelected(view.isSelected)
        if (hasSortDirection && i.sortDirection != null) setSortDirection(builder, i.sortDirection)
        return builder.build()
    }

    @SuppressLint("NewApi")
    private fun setSortDirection(builder: CollectionItemInfo.Builder, direction: Int) {
        builder.setSortDirection(direction)
    }

    private fun scheduleRangeEvent(view: View, state: State) {
        val sender = state.rangeSender ?: WeakReference(view).let { ref ->
            Runnable { ref.get()?.sendAccessibilityEvent(AccessibilityEvent.TYPE_VIEW_SELECTED) }
        }.also { state.rangeSender = it }
        handler.removeCallbacks(sender)
        handler.postDelayed(sender, RANGE_EVENT_DELAY_MS)
    }

    // ---- Delegate property getters / setters / calls ----

    fun hasSortDirection(): Boolean = hasSortDirection

    fun isAccessibilityFocused(view: View): Boolean = view.isAccessibilityFocused

    fun getRole(view: View): String? = AccessibilityBridge.roleKey(states[view]?.role)

    fun setRole(view: View, role: String?): String = try {
        val className = AccessibilityBridge.roleClassName(role)
        if (className == null && states[view] == null) {
            ""
        } else {
            ensure(view).role = className
            changed(view)
            ""
        }
    } catch (e: NacreTypeError) {
        e.message ?: "invalid accessibilityRole"
    }

    fun getCheckedJson(view: View): String = when (states[view]?.checked) {
        CHECKED_TRUE -> "true"
        CHECKED_FALSE -> "false"
        CHECKED_PARTIAL -> "\"partial\""
        else -> "null"
    }

    fun setCheckedJson(view: View, json: String): String {
        val parsed = when (json) {
            "null" -> null
            "true" -> CHECKED_TRUE
            "false" -> CHECKED_FALSE
            "\"partial\"" -> {
                if (Build.VERSION.SDK_INT < 36) return "accessibilityChecked: \"partial\" needs Android 16 or later"
                CHECKED_PARTIAL
            }
            else -> return "accessibilityChecked: expected true, false, \"partial\" or null"
        }
        if (parsed == null && states[view] == null) return ""
        val d = ensure(view)
        d.checked = parsed
        changed(
            view,
            when {
                usesSwitchDefault(view, d) -> AccessibilityEvent.CONTENT_CHANGE_TYPE_STATE_DESCRIPTION
                Build.VERSION.SDK_INT >= 36 -> AccessibilityEvent.CONTENT_CHANGE_TYPE_CHECKED
                else -> AccessibilityEvent.CONTENT_CHANGE_TYPE_UNDEFINED
            },
        )
        return ""
    }

    fun getActionsJson(view: View): String {
        val list = states[view]?.entries ?: emptyList()
        val arr = JSONArray()
        for (e in list) {
            val o = JSONObject()
            if (e.custom != null) {
                o.put("custom", e.custom).put("label", e.label)
            } else if (e.remove) {
                o.put("action", e.actionName).put("remove", true)
            } else {
                o.put("action", e.actionName).put("label", e.label ?: JSONObject.NULL)
            }
            arr.put(o)
        }
        return arr.toString()
    }

    fun setActionsJson(view: View, json: String): String = try {
        val specs = AccessibilityBridge.parseActionEntries(json, Build.VERSION.SDK_INT)
        if (specs.isEmpty() && states[view] == null) {
            ""
        } else {
            val d = ensure(view)
            d.entries = specs.map { spec ->
                val action = spec.actionName?.let {
                    actionForName(it) ?: throw NacreTypeError("accessibilityAction: invalid value '$it'")
                }
                Entry(spec.actionName, action, spec.customName, spec.label, spec.remove)
            }
            changed(view)
            ""
        }
    } catch (e: NacreTypeError) {
        e.message ?: "invalid accessibilityActions"
    }

    fun getRoleDescription(view: View): String? = states[view]?.roleDescription

    fun setRoleDescription(view: View, description: String?) {
        if (description == null && states[view] == null) return
        ensure(view).roleDescription = description
        changed(view)
    }

    fun getRangeInfoJson(view: View): String {
        val r = states[view]?.range ?: return "null"
        if (r.type == RangeInfo.RANGE_TYPE_INDETERMINATE) {
            return JSONObject()
                .put("type", "indeterminate")
                .put("min", JSONObject.NULL)
                .put("max", JSONObject.NULL)
                .put("current", JSONObject.NULL)
                .toString()
        }
        return JSONObject()
            .put("type", AccessibilityBridge.rangeTypeName(r.type))
            .put("min", r.min?.toDouble() ?: JSONObject.NULL)
            .put("max", r.max?.toDouble() ?: JSONObject.NULL)
            .put("current", (r.current ?: 0f).toDouble())
            .toString()
    }

    fun setRangeInfoJson(view: View, json: String): String = try {
        if (json == "null") {
            if (states[view] != null) {
                ensure(view).range = null
                changed(view)
            }
            ""
        } else {
            val o = JSONObject(json)
            val type = AccessibilityBridge.rangeTypeCode(o.getString("type"), Build.VERSION.SDK_INT)
            val min = if (o.isNull("min")) null else o.getDouble("min").toFloat()
            val max = if (o.isNull("max")) null else o.getDouble("max").toFloat()
            val current = if (o.isNull("current")) null else o.getDouble("current").toFloat()
            val d = ensure(view)
            d.range = Range(type, min, max, current)
            changed(view)
            if (view.isAttachedToWindow) scheduleRangeEvent(view, d)
            ""
        }
    } catch (e: Exception) {
        e.message ?: "invalid accessibilityRangeInfo"
    }

    fun getExpandedJson(view: View): String {
        if (Build.VERSION.SDK_INT < 36) return "null"
        return when (states[view]?.expanded) {
            AccessibilityNodeInfo.EXPANDED_STATE_FULL -> "true"
            AccessibilityNodeInfo.EXPANDED_STATE_COLLAPSED -> "false"
            AccessibilityNodeInfo.EXPANDED_STATE_PARTIAL -> "\"partial\""
            else -> "null"
        }
    }

    fun setExpandedJson(view: View, json: String): String {
        if (Build.VERSION.SDK_INT < 36) return ""
        val code = when (json) {
            "null" -> null
            "true" -> AccessibilityNodeInfo.EXPANDED_STATE_FULL
            "false" -> AccessibilityNodeInfo.EXPANDED_STATE_COLLAPSED
            "\"partial\"" -> AccessibilityNodeInfo.EXPANDED_STATE_PARTIAL
            else -> return "accessibilityExpanded: expected true, false, \"partial\" or null"
        }
        if (code == null && states[view] == null) return ""
        ensure(view).expanded = code
        changed(view, AccessibilityEvent.CONTENT_CHANGE_TYPE_EXPANDED)
        return ""
    }

    fun getCollectionInfoJson(view: View): String {
        val c = states[view]?.collection ?: return "null"
        val o = JSONObject()
            .put("rowCount", c.rowCount ?: JSONObject.NULL)
            .put("columnCount", c.columnCount ?: JSONObject.NULL)
            .put("isHierarchical", c.hierarchical)
            .put("selectionMode", AccessibilityBridge.selectionModeName(c.selectionMode))
        if (Build.VERSION.SDK_INT >= 35) {
            o.put("itemCount", c.itemCount ?: JSONObject.NULL)
            o.put("importantForAccessibilityItemCount", c.importantItemCount ?: JSONObject.NULL)
        }
        return o.toString()
    }

    fun setCollectionInfoJson(view: View, json: String): String = try {
        if (json == "null") {
            if (states[view] != null) {
                ensure(view).collection = null
                changed(view)
            }
            ""
        } else {
            val o = JSONObject(json)
            val rowCount = if (o.isNull("rowCount")) null else o.getInt("rowCount")
            val columnCount = if (o.isNull("columnCount")) null else o.getInt("columnCount")
            val hierarchical = o.optBoolean("isHierarchical", false)
            val selectionMode = AccessibilityBridge.selectionModeCode(o.optString("selectionMode", "none"))
            val itemCount = if (!o.has("itemCount") || o.isNull("itemCount")) null else o.getInt("itemCount")
            val importantCount =
                if (!o.has("importantForAccessibilityItemCount") || o.isNull("importantForAccessibilityItemCount")) null
                else o.getInt("importantForAccessibilityItemCount")
            ensure(view).collection = Collection(rowCount, columnCount, hierarchical, selectionMode, itemCount, importantCount)
            changed(view)
            ""
        }
    } catch (e: Exception) {
        e.message ?: "invalid accessibilityCollectionInfo"
    }

    fun getCollectionItemInfoJson(view: View): String {
        val item = states[view]?.item ?: return "null"
        val o = JSONObject()
            .put("rowIndex", item.rowIndex)
            .put("rowSpan", item.rowSpan)
            .put("columnIndex", item.columnIndex)
            .put("columnSpan", item.columnSpan)
        if (Build.VERSION.SDK_INT >= 33) {
            o.put("rowTitle", item.rowTitle ?: JSONObject.NULL)
            o.put("columnTitle", item.columnTitle ?: JSONObject.NULL)
        }
        if (hasSortDirection) {
            o.put("sortDirection", item.sortDirection?.let { AccessibilityBridge.sortDirectionName(it) } ?: "none")
        }
        return o.toString()
    }

    fun setCollectionItemInfoJson(view: View, json: String): String = try {
        if (json == "null") {
            if (states[view] != null) {
                ensure(view).item = null
                changed(view)
            }
            ""
        } else {
            val o = JSONObject(json)
            val rowIndex = o.optInt("rowIndex", 0)
            val rowSpan = o.optInt("rowSpan", 1)
            val columnIndex = o.optInt("columnIndex", 0)
            val columnSpan = o.optInt("columnSpan", 1)
            val rowTitle = if (!o.has("rowTitle") || o.isNull("rowTitle")) null else o.optString("rowTitle")
            val columnTitle = if (!o.has("columnTitle") || o.isNull("columnTitle")) null else o.optString("columnTitle")
            val sort = if (hasSortDirection && o.has("sortDirection") && !o.isNull("sortDirection")) {
                AccessibilityBridge.sortDirectionCode(o.getString("sortDirection"))
            } else {
                null
            }
            ensure(view).item = Item(rowIndex, rowSpan, columnIndex, columnSpan, rowTitle, columnTitle, sort)
            changed(view)
            ""
        }
    } catch (e: Exception) {
        e.message ?: "invalid accessibilityCollectionItemInfo"
    }

    fun performAccessibilityAction(view: View, actionName: String, argsJson: String?): Boolean {
        AccessibilityBridge.validateStandardActionName(actionName, Build.VERSION.SDK_INT)
        val action = actionForName(actionName)
            ?: throw NacreTypeError("performAccessibilityAction: unsupported action '$actionName'")
        val bundle = argsJson?.let { bundleOf(actionName, JSONObject(it)) }
        return view.performAccessibilityAction(action.id, bundle)
    }

    fun subscribe(view: View, type: String, on: Boolean): Boolean {
        if (type != "accessibilityaction" && type != "accessibilityfocus" && type != "accessibilityblur") return false
        val d = if (on) ensure(view) else states[view] ?: return true
        when (type) {
            "accessibilityaction" -> d.wantsAction = on
            "accessibilityfocus" -> d.wantsFocus = on
            "accessibilityblur" -> d.wantsBlur = on
        }
        return true
    }

    private fun usesSwitchDefault(view: View, state: State): Boolean =
        state.role == SWITCH_CLASS && (state.checked == CHECKED_TRUE || state.checked == CHECKED_FALSE) &&
            view.stateDescription.isNullOrEmpty()

    @SuppressLint("DiscouragedApi")
    private fun switchStateDescription(view: View, on: Boolean): CharSequence? {
        val res = view.resources
        val id = res.getIdentifier(if (on) "capital_on" else "capital_off", "string", "android")
        return if (id == 0) null else res.getString(id)
    }

    @Suppress("DEPRECATION")
    private fun setCheckedBefore36(info: AccessibilityNodeInfo, checked: Boolean) {
        info.isChecked = checked
    }

    private fun nodeChecked(state: Int): Int = when (state) {
        CHECKED_TRUE -> AccessibilityNodeInfo.CHECKED_STATE_TRUE
        CHECKED_PARTIAL -> AccessibilityNodeInfo.CHECKED_STATE_PARTIAL
        else -> AccessibilityNodeInfo.CHECKED_STATE_FALSE
    }

    private companion object {
        const val CHECKED_FALSE = 0
        const val CHECKED_TRUE = 1
        const val CHECKED_PARTIAL = 2
        const val CUSTOM_ID_BASE = 0x3f000000
        const val RANGE_EVENT_DELAY_MS = 200L
        const val SWITCH_CLASS = "android.widget.Switch"
    }
}
