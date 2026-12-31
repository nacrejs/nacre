package nacre.runtime

import android.app.Application
import android.webkit.ConsoleMessage
import android.webkit.WebSettings
import android.webkit.WebView
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class WebViewBridgeTest {

    private class FakeApplication : Application() {
        val registered = mutableListOf<ActivityLifecycleCallbacks>()

        override fun registerActivityLifecycleCallbacks(callback: ActivityLifecycleCallbacks) {
            registered += callback
        }

        override fun unregisterActivityLifecycleCallbacks(callback: ActivityLifecycleCallbacks) {
            registered.remove(callback)
        }
    }

    private class NoopEmitter : NativeBridge.Emitter {
        override fun plain(target: Any, type: String) {}
        override fun json(target: Any, type: String, json: String, eventClass: String) {}
        override fun obj(target: Any, type: String, payload: Any, eventClass: String) {}
        override fun plainNow(target: Any, type: String) {}
        override fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean): Boolean = false
    }

    @Test
    fun webSettingsCacheAndMixedContentEnumsMapCorrectlyAndRejectInvalid() {
        assertEquals(WebSettings.LOAD_DEFAULT, WebViewBridge.cacheModeCode("default"))
        assertEquals(WebSettings.LOAD_CACHE_ELSE_NETWORK, WebViewBridge.cacheModeCode("cacheElseNetwork"))
        assertEquals(WebSettings.LOAD_NO_CACHE, WebViewBridge.cacheModeCode("noCache"))
        assertEquals(WebSettings.LOAD_CACHE_ONLY, WebViewBridge.cacheModeCode("cacheOnly"))
        assertEquals("noCache", WebViewBridge.cacheModeName(WebSettings.LOAD_NO_CACHE))
        assertThrows(NacreTypeError::class.java) { WebViewBridge.cacheModeCode("offline") }

        assertEquals(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW, WebViewBridge.mixedContentCode("alwaysAllow"))
        assertEquals(WebSettings.MIXED_CONTENT_NEVER_ALLOW, WebViewBridge.mixedContentCode("neverAllow"))
        assertEquals(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE, WebViewBridge.mixedContentCode("compatibilityMode"))
        assertEquals("compatibilityMode", WebViewBridge.mixedContentName(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE))
        assertThrows(NacreTypeError::class.java) { WebViewBridge.mixedContentCode("allow") }
    }

    @Test
    fun consoleLevelAndRendererPriorityMapAndroidConstants() {
        assertEquals("tip", WebViewBridge.consoleLevelName(ConsoleMessage.MessageLevel.TIP))
        assertEquals("log", WebViewBridge.consoleLevelName(ConsoleMessage.MessageLevel.LOG))
        assertEquals("warning", WebViewBridge.consoleLevelName(ConsoleMessage.MessageLevel.WARNING))
        assertEquals("error", WebViewBridge.consoleLevelName(ConsoleMessage.MessageLevel.ERROR))
        assertEquals("debug", WebViewBridge.consoleLevelName(ConsoleMessage.MessageLevel.DEBUG))

        assertEquals("waived", WebViewBridge.rendererPriorityName(WebView.RENDERER_PRIORITY_WAIVED))
        assertEquals("bound", WebViewBridge.rendererPriorityName(WebView.RENDERER_PRIORITY_BOUND))
        assertEquals("important", WebViewBridge.rendererPriorityName(WebView.RENDERER_PRIORITY_IMPORTANT))
    }

    @Test
    fun headerMapParsingValidatesStringEntries() {
        val parsed = WebViewBridge.headersMapFromJson(
            JSONObject().put("X-Test", "1").put("Accept", "text/html").toString(),
        )
        assertEquals(mapOf("X-Test" to "1", "Accept" to "text/html"), parsed)

        assertThrows(NacreTypeError::class.java) {
            WebViewBridge.headersMapFromJson(JSONObject().put("X-Bad", 42).toString())
        }
        assertThrows(NacreTypeError::class.java) {
            WebViewBridge.headersMapFromJson("not-json")
        }
    }

    @Test
    fun webViewServicesCloseUnregistersActivityCallbacksIdempotently() {
        val app = FakeApplication()
        val services = WebViewServices(app, NoopEmitter(), { _, _ -> }, {})
        assertEquals(1, app.registered.size)

        services.close()
        assertEquals(0, app.registered.size)

        services.close()
        assertEquals(0, app.registered.size)
    }

    @Test
    fun allowedOriginRulesParsingValidatesNonEmptyStringArray() {
        val rules = WebViewBridge.allowedOriginRulesFromJson("""["https://app.example.com","*"]""")
        assertEquals(setOf("https://app.example.com", "*"), rules)

        assertThrows(NacreTypeError::class.java) {
            WebViewBridge.allowedOriginRulesFromJson("[]")
        }
        assertThrows(NacreTypeError::class.java) {
            WebViewBridge.allowedOriginRulesFromJson("""[123]""")
        }
        assertThrows(NacreTypeError::class.java) {
            WebViewBridge.allowedOriginRulesFromJson("""[""]""")
        }
    }
}
