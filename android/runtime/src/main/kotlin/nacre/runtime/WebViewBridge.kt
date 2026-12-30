// Pure-native android.webkit bridges: WebView, WebSettings, CookieManager, WebStorage,
// WebBackForwardList, WebHistoryItem, WebMessagePort, WebViewClient, and WebChromeClient.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.content.pm.PackageInfo
import android.graphics.Bitmap
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.webkit.ConsoleMessage
import android.webkit.CookieManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.SslErrorHandler
import android.webkit.ValueCallback
import android.webkit.WebBackForwardList
import android.webkit.WebChromeClient
import android.webkit.WebHistoryItem
import android.webkit.WebMessage
import android.webkit.WebMessagePort
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.view.ViewGroup
import androidx.webkit.ScriptHandler
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.util.WeakHashMap

internal object WebViewBridge {
    fun cacheModeCode(name: String): Int = when (name) {
        "default" -> WebSettings.LOAD_DEFAULT
        "cacheElseNetwork" -> WebSettings.LOAD_CACHE_ELSE_NETWORK
        "noCache" -> WebSettings.LOAD_NO_CACHE
        "cacheOnly" -> WebSettings.LOAD_CACHE_ONLY
        else -> throw NacreTypeError("cacheMode: invalid value '$name'")
    }

    fun cacheModeName(code: Int): String = when (code) {
        WebSettings.LOAD_CACHE_ELSE_NETWORK -> "cacheElseNetwork"
        WebSettings.LOAD_NO_CACHE -> "noCache"
        WebSettings.LOAD_CACHE_ONLY -> "cacheOnly"
        else -> "default"
    }

    fun mixedContentCode(name: String): Int = when (name) {
        "alwaysAllow" -> WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        "neverAllow" -> WebSettings.MIXED_CONTENT_NEVER_ALLOW
        "compatibilityMode" -> WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
        else -> throw NacreTypeError("mixedContentMode: invalid value '$name'")
    }

    fun mixedContentName(code: Int): String = when (code) {
        WebSettings.MIXED_CONTENT_ALWAYS_ALLOW -> "alwaysAllow"
        WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE -> "compatibilityMode"
        else -> "neverAllow"
    }

    fun consoleLevelName(level: ConsoleMessage.MessageLevel): String = when (level) {
        ConsoleMessage.MessageLevel.TIP -> "tip"
        ConsoleMessage.MessageLevel.LOG -> "log"
        ConsoleMessage.MessageLevel.WARNING -> "warning"
        ConsoleMessage.MessageLevel.ERROR -> "error"
        ConsoleMessage.MessageLevel.DEBUG -> "debug"
    }

    fun rendererPriorityName(priority: Int): String = when (priority) {
        WebView.RENDERER_PRIORITY_WAIVED -> "waived"
        WebView.RENDERER_PRIORITY_BOUND -> "bound"
        else -> "important"
    }

    fun headersMapFromJson(json: String): Map<String, String> {
        val o = try {
            JSONObject(json)
        } catch (_: Exception) {
            throw NacreTypeError("loadUrl: additionalHttpHeaders must be an object")
        }
        val map = LinkedHashMap<String, String>(o.length())
        val keys = o.keys()
        while (keys.hasNext()) {
            val k = keys.next()
            val v = o.opt(k) as? String
                ?: throw NacreTypeError("loadUrl: header '$k' value must be a string")
            map[k] = v
        }
        return map
    }

    fun requestToJson(req: WebResourceRequest): JSONObject {
        val headers = JSONObject()
        req.requestHeaders?.forEach { (k, v) -> headers.put(k, v) }
        return JSONObject()
            .put("url", req.url?.toString() ?: "")
            .put("method", req.method ?: "GET")
            .put("isForMainFrame", req.isForMainFrame)
            .put("isRedirect", req.isRedirect)
            .put("hasGesture", req.hasGesture())
            .put("requestHeaders", headers)
    }

    fun currentPackageJson(info: PackageInfo?): String {
        if (info == null) return "null"
        return JSONObject()
            .put("packageName", info.packageName)
            .put("versionName", info.versionName ?: JSONObject.NULL)
            .toString()
    }

    fun allowedOriginRulesFromJson(json: String): Set<String> {
        val arr = try {
            JSONArray(json)
        } catch (_: Exception) {
            throw NacreTypeError("addDocumentStartJavaScript: allowedOriginRules must be an array of strings")
        }
        if (arr.length() == 0) {
            throw NacreTypeError("addDocumentStartJavaScript: allowedOriginRules must not be empty")
        }
        val out = LinkedHashSet<String>(arr.length())
        for (i in 0 until arr.length()) {
            val item = arr.opt(i) as? String
                ?: throw NacreTypeError("addDocumentStartJavaScript: allowedOriginRules[$i] must be a string")
            if (item.isEmpty()) {
                throw NacreTypeError("addDocumentStartJavaScript: allowedOriginRules[$i] must not be empty")
            }
            out.add(item)
        }
        return out
    }
}

internal class NacreWebView(context: android.content.Context) : WebView(context) {
    fun requestLayoutIfWrapContent() {
        val lp = layoutParams
        if (lp == null || lp.height == ViewGroup.LayoutParams.WRAP_CONTENT) {
            post {
                invalidate()
                requestLayout()
            }
        }
    }
}

internal class WebViewServices(
    private val app: Application,
    private val emitter: NativeBridge.Emitter,
    private val invokeCallback: (Int, String) -> Unit,
    private val releaseCallback: (Int) -> Unit,
) {
    private val handler: Handler by lazy(LazyThreadSafetyMode.NONE) { Handler(Looper.getMainLooper()) }

    private class State {
        val subscribed = HashSet<String>()
        var destroyed = false
        var favicon: Bitmap? = null
    }

    private val states = WeakHashMap<WebView, State>()
    private val activityViews = WeakHashMap<Activity, MutableList<WeakReference<WebView>>>()
    private val pendingPorts = HashMap<Int, Array<WebMessagePort>>()
    private val subscribedPorts = WeakHashMap<WebMessagePort, Boolean>()
    private var nextPortsToken = 0
    private var callbacksRegistered = false

    private val activityCallbacks = object : Application.ActivityLifecycleCallbacks {
        override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {}
        override fun onActivityStarted(activity: Activity) {}
        override fun onActivityResumed(activity: Activity) {}
        override fun onActivityPaused(activity: Activity) {}
        override fun onActivityStopped(activity: Activity) {}
        override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
        override fun onActivityDestroyed(activity: Activity) {
            val refs = activityViews.remove(activity) ?: return
            for (ref in refs) {
                val wv = ref.get() ?: continue
                destroyWebView(wv)
            }
        }
    }

    init {
        app.registerActivityLifecycleCallbacks(activityCallbacks)
        callbacksRegistered = true
    }

    private fun stateOf(wv: WebView): State = states.getOrPut(wv) { State() }

    private fun emitIfSubscribed(
        wv: WebView,
        type: String,
        payload: JSONObject,
        eventClass: String = "WebViewPageEvent",
    ) {
        val st = states[wv] ?: return
        if (st.destroyed || type !in st.subscribed) return
        emitter.json(wv, type, payload.toString(), eventClass)
    }

    private fun createClient(): WebViewClient = object : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val st = states[view] ?: return false
            if (st.destroyed || "overrideurlloading" !in st.subscribed) return false
            return emitter.jsonNow(
                view,
                "overrideurlloading",
                WebViewBridge.requestToJson(request).toString(),
                "WebResourceRequestEvent",
                true,
            )
        }

        override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
            val st = states[view] ?: return
            st.favicon = favicon
            if (st.destroyed || "pagestarted" !in st.subscribed) return
            val json = JSONObject().put("url", url ?: "")
            emitter.json(view, "pagestarted", json.toString(), "WebViewPageEvent")
        }

        override fun onPageCommitVisible(view: WebView, url: String?) {
            (view as? NacreWebView)?.requestLayoutIfWrapContent()
            emitIfSubscribed(view, "pagecommitvisible", JSONObject().put("url", url ?: ""))
        }

        override fun onPageFinished(view: WebView, url: String?) {
            (view as? NacreWebView)?.requestLayoutIfWrapContent()
            emitIfSubscribed(view, "pagefinished", JSONObject().put("url", url ?: ""))
        }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            val st = states[view] ?: return
            if (st.destroyed || "receivederror" !in st.subscribed) return
            val json = JSONObject()
                .put("request", WebViewBridge.requestToJson(request))
                .put("errorCode", error.errorCode)
                .put("description", error.description?.toString() ?: "")
            emitter.json(view, "receivederror", json.toString(), "WebViewErrorEvent")
        }

        override fun onReceivedHttpError(
            view: WebView,
            request: WebResourceRequest,
            errorResponse: WebResourceResponse,
        ) {
            val st = states[view] ?: return
            if (st.destroyed || "receivedhttperror" !in st.subscribed) return
            val json = JSONObject()
                .put("request", WebViewBridge.requestToJson(request))
                .put("statusCode", errorResponse.statusCode)
                .put("reasonPhrase", errorResponse.reasonPhrase ?: "")
            emitter.json(view, "receivedhttperror", json.toString(), "WebViewHttpErrorEvent")
        }

        override fun onReceivedSslError(view: WebView, handler: SslErrorHandler, error: SslError) {
            handler.cancel()
        }

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            val st = states[view] ?: return false
            if (st.destroyed || "renderprocessgone" !in st.subscribed) return false
            val json = JSONObject()
                .put("didCrash", detail.didCrash())
                .put("rendererPriorityAtExit", WebViewBridge.rendererPriorityName(detail.rendererPriorityAtExit()))
            return emitter.jsonNow(
                view,
                "renderprocessgone",
                json.toString(),
                "WebViewRenderProcessGoneEvent",
                true,
            )
        }
    }

    private fun createChromeClient(): WebChromeClient = object : WebChromeClient() {
        override fun onReceivedTitle(view: WebView, title: String?) {
            val st = states[view] ?: return
            if (st.destroyed || "receivedtitle" !in st.subscribed) return
            emitter.json(view, "receivedtitle", JSONObject().put("title", title ?: "").toString(), "WebViewTitleEvent")
        }

        override fun onProgressChanged(view: WebView, newProgress: Int) {
            val st = states[view] ?: return
            if (st.destroyed || "progresschanged" !in st.subscribed) return
            emitter.json(view, "progresschanged", JSONObject().put("progress", newProgress).toString(), "WebViewProgressEvent")
        }

        override fun onConsoleMessage(consoleMessage: ConsoleMessage): Boolean {
            return false
        }

        override fun onReceivedIcon(view: WebView, icon: Bitmap?) {
            states[view]?.favicon = icon
        }

        override fun onCreateWindow(view: WebView, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message?): Boolean {
            val st = states[view] ?: return false
            if (st.destroyed || "createwindow" !in st.subscribed) return false
            val json = JSONObject()
                .put("isDialog", isDialog)
                .put("isUserGesture", isUserGesture)
            emitter.json(view, "createwindow", json.toString(), "WebViewCreateWindowEvent")
            return false
        }

        override fun onCloseWindow(window: WebView) {
            val st = states[window] ?: return
            if (st.destroyed || "closewindow" !in st.subscribed) return
            emitter.plain(window, "closewindow")
        }
    }

    fun createWebView(activity: Activity): WebView {
        val wv = NacreWebView(activity)
        val st = stateOf(wv)
        val client = createClient()
        val chrome = object : WebChromeClient() {
            override fun onReceivedTitle(view: WebView, title: String?) {
                if (st.destroyed || "receivedtitle" !in st.subscribed) return
                emitter.json(view, "receivedtitle", JSONObject().put("title", title ?: "").toString(), "WebViewTitleEvent")
            }

            override fun onProgressChanged(view: WebView, newProgress: Int) {
                if (newProgress >= 100) (view as? NacreWebView)?.requestLayoutIfWrapContent()
                if (st.destroyed || "progresschanged" !in st.subscribed) return
                emitter.json(view, "progresschanged", JSONObject().put("progress", newProgress).toString(), "WebViewProgressEvent")
            }

            override fun onConsoleMessage(consoleMessage: ConsoleMessage): Boolean {
                if (st.destroyed || "consolemessage" !in st.subscribed) return false
                val json = JSONObject()
                    .put("message", consoleMessage.message() ?: "")
                    .put("sourceId", consoleMessage.sourceId() ?: "")
                    .put("lineNumber", consoleMessage.lineNumber())
                    .put("messageLevel", WebViewBridge.consoleLevelName(consoleMessage.messageLevel()))
                emitter.json(wv, "consolemessage", json.toString(), "WebViewConsoleMessageEvent")
                return false
            }

            override fun onReceivedIcon(view: WebView, icon: Bitmap?) {
                st.favicon = icon
            }

            override fun onCreateWindow(view: WebView, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message?): Boolean {
                if (st.destroyed || "createwindow" !in st.subscribed) return false
                val json = JSONObject()
                    .put("isDialog", isDialog)
                    .put("isUserGesture", isUserGesture)
                emitter.json(view, "createwindow", json.toString(), "WebViewCreateWindowEvent")
                return false
            }

            override fun onCloseWindow(window: WebView) {
                if (st.destroyed || "closewindow" !in st.subscribed) return
                emitter.plain(window, "closewindow")
            }
        }
        wv.webViewClient = client
        wv.webChromeClient = chrome
        activityViews.getOrPut(activity) { mutableListOf() }.add(WeakReference(wv))
        return wv
    }

    fun destroyWebView(wv: WebView) {
        val st = states[wv]
        if (st != null) {
            if (st.destroyed) return
            st.destroyed = true
            st.subscribed.clear()
            st.favicon = null
        }
        try {
            wv.stopLoading()
            wv.destroy()
        } catch (_: RuntimeException) {
        }
    }

    fun loadUrl(wv: WebView, url: String, headersJson: String?) {
        if (headersJson == null) {
            wv.loadUrl(url)
        } else {
            wv.loadUrl(url, WebViewBridge.headersMapFromJson(headersJson))
        }
    }

    fun evaluateJavascript(wv: WebView, script: String, cbId: Int) {
        if (cbId <= 0) {
            wv.evaluateJavascript(script, null)
            return
        }
        wv.evaluateJavascript(
            script,
            ValueCallback { value ->
                val payload = if (value == null) "[null]" else "[${JSONObject.quote(value)}]"
                invokeCallback(cbId, payload)
            },
        )
    }

    fun createWebMessageChannel(wv: WebView): Array<WebMessagePort> = wv.createWebMessageChannel()

    fun postWebMessage(wv: WebView, data: String?, ports: Array<WebMessagePort>?, targetOrigin: String) {
        val msg = WebMessage(data, ports)
        wv.postWebMessage(msg, android.net.Uri.parse(targetOrigin))
    }

    fun postPortMessage(port: WebMessagePort, data: String?, ports: Array<WebMessagePort>?) {
        port.postMessage(WebMessage(data, ports))
    }

    fun isFeatureSupported(feature: String): Boolean = WebViewFeature.isFeatureSupported(feature)

    fun addDocumentStartJavaScript(wv: WebView, script: String, allowedOriginRulesJson: String): ScriptHandler =
        WebViewCompat.addDocumentStartJavaScript(
            wv,
            script,
            WebViewBridge.allowedOriginRulesFromJson(allowedOriginRulesJson),
        )

    fun takeMessagePorts(token: Int): Array<WebMessagePort> = pendingPorts.remove(token) ?: emptyArray()

    fun currentWebViewPackageJson(): String =
        WebViewBridge.currentPackageJson(WebView.getCurrentWebViewPackage())

    fun clearClientCertPreferences(cbId: Int) {
        if (cbId <= 0) {
            WebView.clearClientCertPreferences(null)
        } else {
            WebView.clearClientCertPreferences { invokeCallback(cbId, "[]") }
        }
    }

    fun defaultUserAgent(): String = WebSettings.getDefaultUserAgent(app)

    fun setCookie(url: String, value: String, cbId: Int) {
        val cm = CookieManager.getInstance()
        if (cbId <= 0) {
            cm.setCookie(url, value)
        } else {
            cm.setCookie(url, value) { ok -> invokeCallback(cbId, "[${if (ok) "true" else "false"}]") }
        }
    }

    fun removeSessionCookies(cbId: Int) {
        val cm = CookieManager.getInstance()
        if (cbId <= 0) {
            cm.removeSessionCookies(null)
        } else {
            cm.removeSessionCookies { ok -> invokeCallback(cbId, "[${if (ok) "true" else "false"}]") }
        }
    }

    fun removeAllCookies(cbId: Int) {
        val cm = CookieManager.getInstance()
        if (cbId <= 0) {
            cm.removeAllCookies(null)
        } else {
            cm.removeAllCookies { ok -> invokeCallback(cbId, "[${if (ok) "true" else "false"}]") }
        }
    }

    @Suppress("UNCHECKED_CAST")
    fun webStorageGetOrigins(cbId: Int) {
        WebStorage.getInstance().getOrigins { rawMap ->
            val out = JSONObject()
            if (rawMap != null) {
                for ((k, v) in rawMap as Map<*, *>) {
                    val key = k as? String ?: continue
                    val originObj = v as? WebStorage.Origin ?: continue
                    out.put(
                        key,
                        JSONObject()
                            .put("origin", originObj.origin)
                            .put("quota", originObj.quota)
                            .put("usage", originObj.usage),
                    )
                }
            }
            invokeCallback(cbId, "[$out]")
        }
    }

    fun webStorageGetQuota(origin: String, cbId: Int) {
        WebStorage.getInstance().getQuotaForOrigin(origin) { q ->
            invokeCallback(cbId, "[${q ?: 0L}]")
        }
    }

    fun webStorageGetUsage(origin: String, cbId: Int) {
        WebStorage.getInstance().getUsageForOrigin(origin) { u ->
            invokeCallback(cbId, "[${u ?: 0L}]")
        }
    }

    fun subscribeWebView(wv: WebView, type: String, on: Boolean): Boolean {
        if (type !in WEBVIEW_EVENTS) return false
        val st = stateOf(wv)
        if (on) st.subscribed += type else st.subscribed -= type
        return true
    }

    fun subscribePort(port: WebMessagePort, type: String, on: Boolean): Boolean {
        if (type != "message") return false
        if (!on) {
            subscribedPorts.remove(port)
            try {
                port.setWebMessageCallback(null)
            } catch (_: RuntimeException) {
            }
            return true
        }
        if (subscribedPorts[port] == true) return true
        subscribedPorts[port] = true
        port.setWebMessageCallback(
            object : WebMessagePort.WebMessageCallback() {
                override fun onMessage(p: WebMessagePort, message: WebMessage) {
                    val ports = message.ports
                    val token = if (ports != null && ports.isNotEmpty()) {
                        (++nextPortsToken).also { pendingPorts[it] = ports }
                    } else {
                        0
                    }
                    val payload = JSONObject()
                        .put("data", message.data ?: JSONObject.NULL)
                        .put("_portsToken", token)
                    emitter.json(p, "@webmessage", payload.toString(), "@WebMessage")
                }
            },
            handler,
        )
        return true
    }

    fun close() {
        if (callbacksRegistered) {
            try {
                app.unregisterActivityLifecycleCallbacks(activityCallbacks)
            } catch (_: RuntimeException) {
            }
            callbacksRegistered = false
        }
        for (refs in activityViews.values) {
            for (ref in refs) {
                ref.get()?.let(::destroyWebView)
            }
        }
        activityViews.clear()
        states.clear()
        pendingPorts.clear()
        subscribedPorts.clear()
    }

    companion object {
        private val WEBVIEW_EVENTS = setOf(
            "overrideurlloading",
            "pagestarted",
            "pagecommitvisible",
            "pagefinished",
            "receivederror",
            "receivedhttperror",
            "renderprocessgone",
            "receivedtitle",
            "progresschanged",
            "consolemessage",
            "createwindow",
            "closewindow",
        )
    }
}
