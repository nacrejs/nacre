package nacre.runtime

import android.view.View
import org.json.JSONObject
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class NativeModulesAndAutofillBridgeTest {

    @Test
    fun autofillBridgeMapsImportanceEnumsAndValidatesHints() {
        assertEquals(View.IMPORTANT_FOR_AUTOFILL_AUTO, AutofillBridge.importantForAutofillCode("auto"))
        assertEquals(
            View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS,
            AutofillBridge.importantForAutofillCode("noExcludeDescendants"),
        )
        assertEquals("yes", AutofillBridge.importantForAutofillName(View.IMPORTANT_FOR_AUTOFILL_YES))

        var threwImp = false
        try {
            AutofillBridge.importantForAutofillCode("never")
        } catch (_: NacreTypeError) {
            threwImp = true
        }
        assertTrue(threwImp)

        val hints = AutofillBridge.validateHints(listOf("username", "loyaltyCardNumber"))
        assertArrayEquals(arrayOf("username", "loyaltyCardNumber"), hints)

        var threwEmptyHint = false
        try {
            AutofillBridge.validateHints(listOf("username", ""))
        } catch (_: NacreTypeError) {
            threwEmptyHint = true
        }
        assertTrue(threwEmptyHint)
    }

    @Test
    fun nativeModuleCodecMarshalsValuesBytesErrorsAndEnvelopes() {
        val m = NativeModule("test.mod")
        m.addMethod("echo") { args ->
            mapOf("arg" to args[0], "bin" to byteArrayOf(1, 2, 3))
        }
        m.addMethod("fail") { _ ->
            throw NativeModuleException("CustomErr", "boom", 42)
        }
        m.addEvent("tick")

        val svc = NativeModuleCodec
        val desc = JSONObject(svc.describe(m))
        assertEquals("""["echo","fail"]""", desc.getJSONArray("sync").toString())
        assertEquals("""[]""", desc.getJSONArray("async").toString())
        assertEquals("""["tick"]""", desc.getJSONArray("events").toString())

        val okEnv = JSONObject(svc.invokeSyncForTest(m, "echo", listOf("hi"), emptyList<Any?>()))
        assertTrue(okEnv.getBoolean("ok"))
        assertTrue(okEnv.has("bytes"))

        val errEnv = JSONObject(svc.invokeSyncForTest(m, "fail", emptyList<Any?>(), emptyList<Any?>()))
        assertFalse(errEnv.getBoolean("ok"))
        val err = errEnv.getJSONObject("error")
        assertEquals("CustomErr", err.getString("name"))
        assertEquals("boom", err.getString("message"))
        assertEquals(42, err.getInt("code"))
    }
}
