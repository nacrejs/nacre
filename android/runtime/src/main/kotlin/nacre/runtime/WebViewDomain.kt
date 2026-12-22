// Web pages: the native half of WebView and webContents. The JS side is in builtin/parts/43-web.js.
//
// The shape follows the iOS group (which follows Electron). The native view is the runtime's own
// NacreWebView (a subclass of android.webkit.WebView), created for the activity it is attached to.
// Callbacks of WebViewClient and WebChromeClient are all turned into internal events on the view
// (starting with @), which the JS side turns into events on webContents. The system asks on the
// spot in only one place: whether to navigate to a URL (shouldOverrideUrlLoading), dispatched
// synchronously and cancelable.
//
// The load Promises (loadURL, loadFile) are tracked here and settled when loading finishes, fails,
// is superseded or is stopped. Failure does not reject; it resolves with {"@error": {...}}: the
// rejection interface cannot carry the system's error code, so the JS side builds a DOMException
// from it and turns the system error into the cause (same as file reading and writing).
//
// The web page's process going away (onRenderProcessGone) must be handled: otherwise the system
// ends the App along with it. When an activity is destroyed, the web views created for it are
// removed from the UI and destroy()ed.
package nacre.runtime

import android.annotation.SuppressLint
import android.app.Activity
import android.app.Application
import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.WeakHashMap

@SuppressLint("ViewConstructor")
internal class NacreWebView(context: Context) : WebView(context) {
    var loadCall = 0           // callId of the pending loadURL / loadFile; 0 means none
    var awaitingStart = false  // after loadURL, this navigation has not started yet (onPageStarted has not come)
    var loadingUrl: String? = null  // the URL handed to the system for the pending load
    var loading = false        // did-start-loading sent, did-stop-loading not yet sent
    var failedUrl: String? = null  // URL where the main document failed; later onPageStarted / onPageFinished for it are ignored
    // URL of a navigation the page started itself, already allowed, that the system has not yet
    // reported as started (onPageStarted has not come). The system's start arrives over a hundred
    // milliseconds later
    var inFlightUrl: String? = null
    // An inFlightUrl still pending at loadURL / loadFile: its late start and errors do not count
    // for this load (otherwise the load would settle early)
    var staleUrl: String? = null
    var stopped = false        // this navigation was stopped by stop()
    var httpStatus: Int? = null
    var crashed = false
    var closed = false
    // Message channel of the preload script: the reply channel the system gave when the page's main
    // document last sent a message (used to send to the page and to answer invoke)
    var replyProxy: JavaScriptReplyProxy? = null
    // findInPage: the request id the results are stamped with, and the text being found (findNext
    // only moves within the current search when the text is the same)
    var findRequest = 0
    var findText: String? = null
}

internal class WebViewDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(NacreWebView::class.java to "WebView")

    // Web views created so far; when an activity is destroyed, the ones in it are removed and
    // destroy()ed
    private val views = WeakHashMap<NacreWebView, Unit>()
    private var closed = false

    private val activityCallbacks = object : Application.ActivityLifecycleCallbacks {
        override fun onActivityDestroyed(activity: Activity) {
            if (closed) return
            for (view in views.keys.toList()) {
                if (view.context === activity) destroyView(view, "the activity was destroyed")
            }
        }
        override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {}
        override fun onActivityStarted(activity: Activity) {}
        override fun onActivityResumed(activity: Activity) {}
        override fun onActivityPaused(activity: Activity) {}
        override fun onActivityStopped(activity: Activity) {}
        override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
    }

    init {
        host.app.registerActivityLifecycleCallbacks(activityCallbacks)
    }

    override fun close() {
        if (closed) return
        closed = true
        host.app.unregisterActivityLifecycleCallbacks(activityCallbacks)
        for (view in views.keys.toList()) destroyView(view, "the runtime was closed")
        views.clear()
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? {
        if (className != "WebView") return null
        val context = objects.getOrNull(0) as? Context
            ?: throw NacreTypeError("new WebView: argument 1 must be a Context")
        val view = NacreWebView(context)
        view.settings.apply {
            // Following Electron: pages run as they would in a browser (Android turns both off by
            // default)
            javaScriptEnabled = true
            domStorageEnabled = true
            // Needed for loadFile with an absolute path (files the App wrote itself); files under
            // the project's assets/ are not affected by it
            allowFileAccess = true
            // window.open and target="_blank" do nothing (following iOS): multiple windows are on,
            // and onCreateWindow provides no window
            setSupportMultipleWindows(true)
        }
        view.webViewClient = Client(view)
        view.webChromeClient = Chrome(view)
        // Results of findInPage: Java counts the active match from 0, Electron (and JS) from 1;
        // with no matches both are 0. Stamped with the request that asked
        view.setFindListener { ordinal, count, done ->
            if (view.closed) return@setFindListener
            val payload = JSONObject()
                .put("requestId", view.findRequest)
                .put("activeMatchOrdinal", if (count == 0) 0 else ordinal + 1)
                .put("matches", count)
                .put("finalUpdate", done)
            host.emitter.json(view, "@found-in-page", payload.toString(), "FoundInPageEvent")
        }
        views[view] = Unit
        return view
    }

    // Class level: reads the preload script, and asks whether the WebView on the phone has the two
    // capabilities preloading needs
    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? {
        if (className != "WebView") return null
        return when (name) {
            "supportsPreload" -> (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT) &&
                WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)).toString()
            "readPreload" -> {
                val path = args.getOrNull(0) as? String ?: throw NacreTypeError("preload: the path must be a string")
                JSONObject.quote(readText(path) ?: throw NacreTypeError("preload: cannot read $path as UTF-8 text"))
            }
            // The system's User-Agent, what a page gets when none is set
            "defaultUserAgent" -> JSONObject.quote(WebSettings.getDefaultUserAgent(host.app))
            // Process-wide: whether Chrome's DevTools can inspect the App's pages. Java has no getter;
            // JS keeps the value
            "setWebContentsDebuggingEnabled" -> {
                val on = args.getOrNull(0) as? Boolean ?: throw NacreTypeError("webContentsDebuggingEnabled: expected a boolean")
                WebView.setWebContentsDebuggingEnabled(on)
                "null"
            }
            else -> null
        }
    }

    // Relative paths start from the project's assets/; absolute paths are files on disk. null if it
    // cannot be read
    private fun readText(path: String): String? = try {
        val bytes = if (path.startsWith("/")) File(path).readBytes()
        else host.app.assets.open("$ASSET_ROOT/$path").use { it.readBytes() }
        String(bytes, Charsets.UTF_8)
    } catch (_: Exception) {
        null
    }

    private fun int(v: Any?, what: String): Int =
        (v as? Double)?.toInt() ?: throw NacreTypeError("$what: expected a number")

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target !is NacreWebView) return null
        return when (name) {
            "getURL" -> JSONObject.quote(target.url ?: "")
            "getTitle" -> JSONObject.quote(target.title ?: "")
            "isLoading" -> target.loading.toString()
            "canGoBack" -> (!target.closed && target.canGoBack()).toString()
            "canGoForward" -> (!target.closed && target.canGoForward()).toString()
            "canGoBackOrForward" -> (!target.closed && target.canGoBackOrForward(int(args.getOrNull(0), name))).toString()
            "goBackOrForward" -> {
                val steps = int(args.getOrNull(0), name)
                if (live(target) && target.canGoBackOrForward(steps)) target.goBackOrForward(steps)
                "null"
            }
            "clearHistory" -> { if (live(target)) target.clearHistory(); "null" }
            // The whole back / forward list: { index, entries: [{ url, title }] }; index is -1 when
            // it is empty
            "@history" -> {
                val list = target.copyBackForwardList()
                val entries = JSONArray()
                for (i in 0 until list.size) {
                    val item = list.getItemAtIndex(i)
                    entries.put(JSONObject().put("url", item.url ?: "").put("title", item.title ?: ""))
                }
                JSONObject().put("index", list.currentIndex).put("entries", entries).toString()
            }
            // [text, forward, findNext, requestId]
            "findInPage" -> {
                val text = args.getOrNull(0) as? String ?: throw NacreTypeError("findInPage: expected a string")
                val forward = args.getOrNull(1) as? Boolean ?: true
                val next = args.getOrNull(2) as? Boolean ?: false
                if (live(target)) {
                    target.findRequest = int(args.getOrNull(3), name)
                    if (next && text == target.findText) {
                        target.findNext(forward)
                    } else {
                        target.findText = text
                        target.findAllAsync(text)
                    }
                }
                "null"
            }
            "stopFindInPage" -> {
                if (live(target)) target.clearMatches()
                target.findText = null
                "null"
            }
            // [userAgent or null (the system's), javascript]
            "@settings" -> {
                target.settings.userAgentString = args.getOrNull(0) as String?
                target.settings.javaScriptEnabled = args.getOrNull(1) as? Boolean ?: true
                "null"
            }
            "goBack" -> { if (live(target) && target.canGoBack()) target.goBack(); "null" }
            "goForward" -> { if (live(target) && target.canGoForward()) target.goForward(); "null" }
            "reload" -> { if (live(target)) target.reload(); "null" }
            "stop" -> {
                if (live(target)) {
                    if (target.loading) target.stopped = true
                    target.stopLoading()
                    abort(target, "stopped by stop()")
                }
                "null"
            }
            // Preload script: runs at the very start of every document in the page (it only really
            // runs in the main document; the check is in the script); messages from the page come
            // in through __nacreIPC injected by the system, and only the main document's are
            // accepted. The origin rule is *: pages from any site get it, same as iOS The storage
            // partition has to be set before this web view does anything, so it comes first
            "@configure" -> {
                val profile = args.getOrNull(0) as? String
                if (profile != null) WebViewCompat.setProfile(target, profile)
                val script = args.getOrNull(1) as? String
                if (script != null) {
                    WebViewCompat.addDocumentStartJavaScript(target, script, setOf("*"))
                    WebViewCompat.addWebMessageListener(target, IPC_OBJECT, setOf("*"), Listener(target))
                }
                "null"
            }
            // Sent to the page's main document: the App's send, and answers to invoke. If the page
            // has not sent a message yet (no preload script configured, not started loading) it is
            // dropped
            "@ipcPost" -> {
                val text = args.getOrNull(0) as? String ?: return "null"
                if (live(target)) target.replyProxy?.postMessage(text)
                "null"
            }
            "close" -> {
                if (!target.closed) {
                    abort(target, "the web contents was closed")
                    target.closed = true
                    if (!target.crashed) {
                        target.stopLoading()
                        target.loadUrl("about:blank")
                        target.clearHistory()
                    }
                }
                "null"
            }
            else -> null
        }
    }

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is NacreWebView) return false
        when (name) {
            // [url, extra headers (a map of name to value) or null]. A Referer among them is the
            // referrer
            "loadURL" -> {
                val url = args.getOrNull(0) as? String ?: return false
                val headers = (args.getOrNull(1) as? Map<*, *>)?.entries?.associate { (k, v) -> k.toString() to v.toString() }
                startLoad(target, callId, url)
                if (headers.isNullOrEmpty()) target.loadUrl(url) else target.loadUrl(url, headers)
            }
            // [url, body]: a POST, the body is a Blob JS made from postData (sent as a form)
            "postURL" -> {
                val url = args.getOrNull(0) as? String ?: return false
                val body = (objects.getOrNull(1) as? NacreBlob)?.data ?: return false
                startLoad(target, callId, url)
                target.postUrl(url, body)
            }
            // [text, MIME type, base URL]: a data: URL's content loaded with a base URL, which is also
            // the page's URL. JS has decoded the data: URL's content into text
            "loadData" -> {
                val data = args.getOrNull(0) as? String ?: return false
                val mimeType = args.getOrNull(1) as? String ?: return false
                val base = args.getOrNull(2) as? String ?: return false
                startLoad(target, callId, base)
                target.loadDataWithBaseURL(base, data, mimeType, null, base)
            }
            "loadFile" -> {
                val path = args.getOrNull(0) as? String ?: return false
                val suffix = args.getOrNull(1) as? String ?: ""
                val url = fileUrl(path) + suffix
                startLoad(target, callId, url)
                target.loadUrl(url)
            }
            "@evaluate" -> {
                val script = args.getOrNull(0) as? String ?: return false
                if (!live(target)) {
                    host.settle.json(callId, "null")
                    return true
                }
                target.evaluateJavascript(script) { result -> host.settle.json(callId, result ?: "null") }
            }
            else -> return false
        }
        return true
    }

    // Relative paths are relative to the project's assets/ (app/ in the APK); absolute paths are
    // files on disk
    private fun fileUrl(path: String): String =
        if (path.startsWith("/")) "file://" + File(path).absolutePath else "$ASSETS_URL/$path"

    private fun live(view: NacreWebView) = !view.closed && !view.crashed

    private fun startLoad(view: NacreWebView, callId: Int, url: String) {
        abort(view, "superseded by another load")
        view.loadCall = callId
        view.awaitingStart = true
        view.loadingUrl = url
        // Not skipped when the URL is the same as this one: if that navigation was superseded by
        // this one its start never comes, and the skipped start would be this load's own, which
        // would then hang
        view.staleUrl = view.inFlightUrl?.takeIf { it != url }
        view.stopped = false
        view.httpStatus = null
    }

    private fun destroyView(view: NacreWebView, why: String) {
        if (!view.closed) {
            abort(view, why)
            view.closed = true
        }
        (view.parent as? ViewGroup)?.removeView(view)
        view.destroy()
        views.remove(view)
    }

    // The pending load ends with AbortError
    private fun abort(view: NacreWebView, why: String) {
        val call = view.loadCall
        if (call == 0) return
        view.loadCall = 0
        host.settle.json(call, failureOf("AbortError", "loadURL: $why", null).toString())
    }

    private fun failureOf(name: String, message: String, cause: JSONObject?): JSONObject {
        val e = JSONObject().put("name", name).put("message", message)
        if (cause != null) e.put("cause", cause)
        return JSONObject().put("@error", e)
    }

    private fun startLoading(view: NacreWebView) {
        if (view.loading) return
        view.loading = true
        host.emitter.plain(view, "@did-start-loading")
    }

    private fun stopLoading(view: NacreWebView) {
        view.loading = false
        view.stopped = false
        view.httpStatus = null
        host.emitter.plain(view, "@did-stop-loading")
    }

    private inner class Client(private val owner: NacreWebView) : WebViewClient() {

        // Whether to navigate there. Only asked for navigations the main document starts itself
        // (the system never asks for loadURL, back or reload); redirects are not asked again
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            if (owner.closed || owner.crashed) return true
            if (!request.isForMainFrame || request.isRedirect) return false
            val payload = JSONObject()
                .put("url", request.url.toString())
                .put("isMainFrame", true)
                .put("hasGesture", request.hasGesture())
            val prevented = host.emitter.jsonNow(owner, "@will-navigate", payload.toString(),
                                                 "WebContentsWillNavigateEvent", true)
            if (!prevented) owner.inFlightUrl = request.url.toString()
            return prevented
        }

        override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
            if (owner.closed || url == owner.failedUrl) return
            owner.failedUrl = null
            owner.inFlightUrl = null
            // The late start of a navigation allowed before loadURL / loadFile: does not count as
            // this load starting
            if (url == owner.staleUrl) owner.staleUrl = null
            else {
                owner.staleUrl = null
                owner.awaitingStart = false
            }
            startLoading(owner)
            val payload = JSONObject().put("url", url).put("httpResponseCode", owner.httpStatus ?: JSONObject.NULL)
            host.emitter.json(owner, "@did-navigate", payload.toString(), "WebContentsDidNavigateEvent")
        }

        // A navigation that only changes the # stays in the same document: the system does not call
        // onPageStarted and does not count it as starting to load, it only updates history (a
        // navigation that changes documents gets onPageStarted first). If the pending load has not
        // started and the URL the system recorded is exactly its URL, then this is it, and it has
        // finished. No load events are sent
        override fun doUpdateVisitedHistory(view: WebView, url: String, isReload: Boolean) {
            val call = owner.loadCall
            if (owner.closed || call == 0 || !owner.awaitingStart) return
            val expected = owner.loadingUrl ?: return
            // The URL the system gives is normalized (spaces and the like encoded as %xx); compare
            // after decoding
            if (url != expected && Uri.decode(url) != Uri.decode(expected)) return
            owner.loadCall = 0
            owner.awaitingStart = false
            host.settle.json(call, "null")
        }

        override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
            if (request.isForMainFrame) owner.httpStatus = response.statusCode
        }

        // The main document failed: send did-fail-load and end this load on the spot (the system
        // does not necessarily give onPageFinished afterwards, and the URL stays on the previous
        // page). The event is sent first and then the Promise settled, so by the time JS gets the
        // Promise these events have already been dispatched
        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (owner.closed || !request.isForMainFrame) return
            startLoading(owner)
            val failedUrl = request.url.toString()
            owner.failedUrl = failedUrl
            owner.inFlightUrl = null
            // What failed is a navigation allowed before loadURL / loadFile: send the event, and
            // this load keeps waiting
            val stale = failedUrl == owner.staleUrl
            if (stale) owner.staleUrl = null
            val description = error.description?.toString() ?: ""
            val payload = JSONObject()
                .put("errorCode", error.errorCode)
                .put("errorDescription", description)
                .put("validatedURL", failedUrl)
                .put("isMainFrame", true)
            host.emitter.json(owner, "@did-fail-load", payload.toString(), "WebContentsDidFailLoadEvent")
            stopLoading(owner)
            val call = owner.loadCall
            if (call != 0 && !stale) {
                owner.loadCall = 0
                val cause = JSONObject().put("name", "WebResourceError").put("message", description)
                    .put("code", error.errorCode)
                host.settle.json(call, failureOf("NetworkError", "loadURL: $description", cause).toString())
            }
        }

        override fun onPageFinished(view: WebView, url: String) {
            if (owner.closed || !owner.loading || url == owner.failedUrl) return
            val finished = !owner.stopped
            if (finished) host.emitter.plain(owner, "@did-finish-load")
            stopLoading(owner)
            val call = owner.loadCall
            if (finished && call != 0 && !owner.awaitingStart) {
                owner.loadCall = 0
                host.settle.json(call, "null")
            }
        }

        // The web page's process went away. Returning true means "handled"; otherwise the system
        // ends the App along with it. This view cannot be used afterwards
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            owner.crashed = true
            abort(owner, "the web page's process is gone")
            owner.loading = false
            val payload = JSONObject().put("reason", if (detail.didCrash()) "crashed" else "killed")
            host.emitter.json(owner, "@render-process-gone", payload.toString(), "WebContentsRenderProcessGoneEvent")
            return true
        }
    }

    private inner class Listener(private val owner: NacreWebView) : WebViewCompat.WebMessageListener {
        override fun onPostMessage(view: WebView, message: WebMessageCompat, sourceOrigin: android.net.Uri,
                                   isMainFrame: Boolean, replyProxy: JavaScriptReplyProxy) {
            if (owner.closed || !isMainFrame) return
            val data = message.data ?: return
            owner.replyProxy = replyProxy
            // The greeting the preload script sends at the start is only so that this side gets the
            // reply channel
            if (data == HELLO) return
            host.emitter.json(owner, "@ipc", JSONObject().put("detail", data).toString(), "CustomEvent")
        }
    }

    private inner class Chrome(private val owner: NacreWebView) : WebChromeClient() {
        override fun onReceivedTitle(view: WebView, title: String?) {
            if (owner.closed) return
            host.emitter.json(owner, "@page-title-updated", JSONObject().put("title", title ?: "").toString(),
                              "WebContentsPageTitleUpdatedEvent")
        }

        override fun onConsoleMessage(message: ConsoleMessage): Boolean {
            if (owner.closed) return true
            val level = when (message.messageLevel()) {
                ConsoleMessage.MessageLevel.WARNING -> "warning"
                ConsoleMessage.MessageLevel.ERROR -> "error"
                ConsoleMessage.MessageLevel.DEBUG -> "debug"
                else -> "info"
            }
            val payload = JSONObject()
                .put("level", level)
                .put("message", message.message() ?: "")
                .put("lineNumber", message.lineNumber())
                .put("sourceId", message.sourceId() ?: "")
            host.emitter.json(owner, "@console-message", payload.toString(), "WebContentsConsoleMessageEvent")
            return true
        }

        // alert / confirm / prompt show no dialog (following iOS): alert returns immediately,
        // confirm is false, prompt is null
        override fun onJsAlert(view: WebView, url: String, message: String, result: JsResult): Boolean {
            result.confirm()
            return true
        }

        override fun onJsConfirm(view: WebView, url: String, message: String, result: JsResult): Boolean {
            result.cancel()
            return true
        }

        override fun onJsPrompt(view: WebView, url: String, message: String, defaultValue: String?,
                                result: JsPromptResult): Boolean {
            result.cancel()
            return true
        }

        override fun onJsBeforeUnload(view: WebView, url: String, message: String, result: JsResult): Boolean {
            result.confirm()
            return true
        }
    }

    companion object {
        // Location of the project's assets/ in the APK (app/, same as ASSET_ROOT in
        // FileSystemDomain)
        const val ASSETS_URL = "file:///android_asset/app"
        const val ASSET_ROOT = "app"
        // The message channel in the page: the name of the object the system injects, and the
        // greeting at the start of the preload script
        const val IPC_OBJECT = "__nacreIPC"
        const val HELLO = "{\"kind\":\"hello\"}"
    }
}
