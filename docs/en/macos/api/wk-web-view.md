# `WKWebView` and WebKit Classes

macOS exposes native WebKit classes directly without custom compatibility wrappers:

- `WKWebView` (extends `NSView`)
- `WKWebViewConfiguration`, `WKWebpagePreferences`
- `WKUserContentController`, `WKUserScript`, `WKScriptMessageEvent`
- `WKWebsiteDataStore`, `WKHTTPCookieStore`, `NSHTTPCookie`

## `WKWebView` Members

| Member | Type | Description |
| --- | --- | --- |
| `new WKWebView(configuration?)` | Constructor | Optional `WKWebViewConfiguration` |
| `URL` / `title` / `isLoading` / `estimatedProgress` | Readonly | Current URL, page title, loading state, and progress |
| `canGoBack` / `canGoForward` / `goBack()` / `goForward()` / `reload()` / `stopLoading()` | Navigation | History traversal and loading control |
| `allowsMagnification` / `magnification` / `pageZoom` / `allowsBackForwardNavigationGestures` / `customUserAgent` / `isInspectable` | Properties | Zoom, trackpad swipe navigation, custom User-Agent, Safari Web Inspector toggle |
| `loadRequest(request)` | Method | Load a URL string, `URL`, or `Request` with method and headers |
| `loadFileURL(url, { allowingReadAccessToURL })` | Method | Load a local HTML file within an allowed directory |
| `loadHTMLString(html, { baseURL? })` | Method | Load an inline HTML string |
| `evaluateJavaScript(script)` | `Promise<unknown>` | Evaluate JS inside the page and return JSON-serializable results |

## Navigation and Message Events

- `WKWebView`:
  - `beforenavigate` (`WKNavigationActionEvent`, cancelable synchronously via `preventDefault()`)
  - `start`, `commit` (`WKNavigationCommitEvent.statusCode`), `finish`, `fail` (`WKNavigationFailEvent`), `terminate`, `createwebview`, `titlechange`
- `WKUserContentController`:
  - `scriptmessage` (`WKScriptMessageEvent` with `name`, `body`, `webView`, `isMainFrame`)
- `WKHTTPCookieStore`:
  - `change` (fired when cookies change)
