package nacre.runtime

import android.view.View
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo.CollectionInfo
import android.view.accessibility.AccessibilityNodeInfo.CollectionItemInfo
import android.view.accessibility.AccessibilityNodeInfo.RangeInfo
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class AccessibilityBridgeTest {

    @Test
    fun viewAccessibilityEnumsMapCorrectlyAndRejectInvalid() {
        assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO, AccessibilityBridge.importanceCode("auto"))
        assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_YES, AccessibilityBridge.importanceCode("yes"))
        assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO, AccessibilityBridge.importanceCode("no"))
        assertEquals(
            View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS,
            AccessibilityBridge.importanceCode("noHideDescendants"),
        )
        assertEquals("noHideDescendants", AccessibilityBridge.importanceName(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS))
        assertThrows(NacreTypeError::class.java) { AccessibilityBridge.importanceCode("hidden") }

        assertEquals(View.ACCESSIBILITY_LIVE_REGION_NONE, AccessibilityBridge.liveRegionCode("none"))
        assertEquals(View.ACCESSIBILITY_LIVE_REGION_POLITE, AccessibilityBridge.liveRegionCode("polite"))
        assertEquals(View.ACCESSIBILITY_LIVE_REGION_ASSERTIVE, AccessibilityBridge.liveRegionCode("assertive"))
        assertEquals("assertive", AccessibilityBridge.liveRegionName(View.ACCESSIBILITY_LIVE_REGION_ASSERTIVE))
        assertThrows(NacreTypeError::class.java) { AccessibilityBridge.liveRegionCode("loud") }

        assertEquals(View.ACCESSIBILITY_DATA_SENSITIVE_AUTO, AccessibilityBridge.dataSensitiveCode("auto"))
        assertEquals(View.ACCESSIBILITY_DATA_SENSITIVE_YES, AccessibilityBridge.dataSensitiveCode("yes"))
        assertEquals(View.ACCESSIBILITY_DATA_SENSITIVE_NO, AccessibilityBridge.dataSensitiveCode("no"))
        assertEquals("yes", AccessibilityBridge.dataSensitiveName(View.ACCESSIBILITY_DATA_SENSITIVE_YES))
        assertThrows(NacreTypeError::class.java) { AccessibilityBridge.dataSensitiveCode("secret") }
    }

    @Test
    fun recommendedTimeoutFlagsCombineAndRejectUnknownNames() {
        val expected = AccessibilityManager.FLAG_CONTENT_ICONS or AccessibilityManager.FLAG_CONTENT_CONTROLS
        assertEquals(expected, AccessibilityBridge.contentFlags(listOf("icons", "controls")))
        assertEquals(0, AccessibilityBridge.contentFlags(emptyList()))
        assertThrows(NacreTypeError::class.java) {
            AccessibilityBridge.contentFlags(listOf("icons", "video"))
        }
    }

    @Test
    fun rolesRangeCollectionAndActionsParsingValidateSpecs() {
        assertEquals("android.widget.Button", AccessibilityBridge.roleClassName("button"))
        assertEquals("android.widget.Switch", AccessibilityBridge.roleClassName("switch"))
        assertEquals("androidx.viewpager.widget.ViewPager", AccessibilityBridge.roleClassName("pager"))
        assertNull(AccessibilityBridge.roleClassName(null))
        assertThrows(NacreTypeError::class.java) { AccessibilityBridge.roleClassName("dialog") }

        assertEquals(RangeInfo.RANGE_TYPE_INT, AccessibilityBridge.rangeTypeCode("int", 30))
        assertEquals(RangeInfo.RANGE_TYPE_PERCENT, AccessibilityBridge.rangeTypeCode("percent", 30))
        assertEquals(RangeInfo.RANGE_TYPE_INDETERMINATE, AccessibilityBridge.rangeTypeCode("indeterminate", 36))
        assertThrows(NacreTypeError::class.java) { AccessibilityBridge.rangeTypeCode("indeterminate", 35) }

        assertEquals(CollectionInfo.SELECTION_MODE_MULTIPLE, AccessibilityBridge.selectionModeCode("multiple"))
        assertEquals(CollectionInfo.SELECTION_MODE_SINGLE, AccessibilityBridge.selectionModeCode("single"))
        assertThrows(NacreTypeError::class.java) { AccessibilityBridge.selectionModeCode("all") }

        val entries = AccessibilityBridge.parseActionEntries(
            JSONArray()
                .put(JSONObject().put("kind", "action").put("action", "click").put("label", "Open"))
                .put(JSONObject().put("kind", "remove").put("action", "longClick"))
                .put(JSONObject().put("kind", "custom").put("custom", "archive").put("label", "Archive"))
                .toString(),
        )
        assertEquals(3, entries.size)
        assertEquals("click", entries[0].actionName)
        assertEquals("Open", entries[0].label)
        assertFalse(entries[0].remove)
        assertTrue(entries[1].remove)
        assertEquals("archive", entries[2].customName)

        assertThrows(NacreTypeError::class.java) {
            AccessibilityBridge.parseActionEntries(
                JSONArray().put(JSONObject().put("kind", "custom").put("custom", "").put("label", "X")).toString(),
            )
        }
    }

    @Test
    fun actionArgumentsCodesValidateGranularityAndScrollDirection() {
        assertEquals("click", AccessibilityBridge.validateStandardActionName("click", 30))
        assertEquals("dragStart", AccessibilityBridge.validateStandardActionName("dragStart", 32))
        assertThrows(NacreTypeError::class.java) { AccessibilityBridge.validateStandardActionName("dragStart", 31) }
        assertEquals("scrollInDirection", AccessibilityBridge.validateStandardActionName("scrollInDirection", 34))
        assertThrows(NacreTypeError::class.java) { AccessibilityBridge.validateStandardActionName("scrollInDirection", 33) }

        assertEquals("word", AccessibilityBridge.granularityName(AccessibilityBridge.granularityCode("word")))
        assertThrows(NacreTypeError::class.java) { AccessibilityBridge.granularityCode("sentence") }

        assertEquals("down", AccessibilityBridge.directionName(AccessibilityBridge.directionCode("down")))
        assertThrows(NacreTypeError::class.java) { AccessibilityBridge.directionCode("inward") }
    }
}
