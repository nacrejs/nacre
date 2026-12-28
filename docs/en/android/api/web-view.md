---
type: reference
native: android.webkit.WebView
---

# `WebView`

**`WebView`** represents Android's native system web view. After adding it to an `Activity` view hierarchy, load pages with [`loadUrl()`](#instance-methods), [`loadData()`](#instance-methods), or [`loadDataWithBaseURL()`](#instance-methods), and observe page lifecycle, errors, titles, progress, and console output through events.

**Inheritance**: [`EventTarget`](event-target.md) → [`View`](view.md) → [`ViewGroup`](view-group.md) → `WebView`

See [Displaying web pages](../guides/web-pages.md) for loading pages, intercepting navigation, and running JavaScript. See [Exchanging messages between a web page and the app](../guides/web-page-messaging.md) for two-way messaging, and [Managing a web page's sign-in state](../guides/web-login.md) for cookies and storage.

## Constructor

```js
new WebView(activity)
```

- `activity`: [`Activity`](activity.md). Required; omitting it or passing anything else throws a `TypeError`.

## Static methods

| Method | Description |
| --- | --- |
| `getCurrentWebViewPackage()` | Returns `{ packageName, versionName }` for the active system WebView package, or `null` if unavailable |
| `setWebContentsDebuggingEnabled(enabled)` | Enables or disables Chrome DevTools remote debugging across the app process |
| `clearClientCertPreferences(onCleared?)` | Clears client certificate preferences; optionally calls `onCleared()` when finished |

## Instance properties

Also inherits all properties from [`ViewGroup`](view-group.md) and [`View`](view.md), such as `layoutParams` and `visibility`.

| Property | Description |
| --- | --- |
| `settings` <small>read-only</small> | The associated [`WebSettings`](web-settings.md) object |
| `url` <small>read-only</small> | URL of the current page, or `null` before loading |
| `originalUrl` <small>read-only</small> | Original URL requested for the current page, or `null` before loading |
| `title` <small>read-only</small> | Title of the current page, or `null` if unset |
| `progress` <small>read-only</small> | Current page load progress, an integer from 0 to 100 |
| `contentHeight` <small>read-only</small> | Content height of the web page (in native pixels) |
| `favicon` <small>read-only</small> | Favicon [`Bitmap`](bitmap.md) of the current page, or `null` |

`WebViewClient` and `WebChromeClient` are installed and managed internally by the runtime; their callbacks are exposed as events.

## Instance methods

Also inherits all methods from [`ViewGroup`](view-group.md) and [`View`](view.md).

| Method | Description |
| --- | --- |
| `destroy()` | Stops loading and destroys the underlying WebView; safe to call repeatedly |
| `loadUrl(url, additionalHttpHeaders?)` | Loads a URL, optionally with extra HTTP headers (`Record<string, string>`) |
| `postUrl(url, postData)` | Loads a URL with `POST` data (`Blob`, `ArrayBuffer`, or `ArrayBufferView`) |
| `loadData(data, mimeType?, encoding?)` | Loads a string of HTML/data (e.g. `'text/html'`, `'utf-8'`) |
| `loadDataWithBaseURL(baseUrl, data, mimeType?, encoding?, historyUrl?)` | Loads string data with explicit base and history URLs |
| `reload()` | Reloads the current page |
| `stopLoading()` | Stops the current load |
| `canGoBack()` | Returns whether the WebView has back history |
| `canGoForward()` | Returns whether the WebView has forward history |
| `canGoBackOrForward(steps)` | Returns whether the WebView can navigate back or forward by `steps` |
| `goBack()` | Navigates back one entry |
| `goForward()` | Navigates forward one entry |
| `goBackOrForward(steps)` | Navigates back or forward by `steps` (negative goes back) |
| `clearCache(includeDiskFiles)` | Clears cached resources; clears disk cache as well when `includeDiskFiles` is `true` |
| `clearFormData()` | Clears saved form auto-fill data |
| `clearHistory()` | Clears internal back/forward history |
| `clearMatches()` | Clears search highlights from `findAllAsync()` |
| `clearSslPreferences()` | Clears remembered SSL certificate error decisions |
| `copyBackForwardList()` | Returns a [`WebBackForwardList`](web-back-forward-list.md) snapshot of history |
| `onPause()` | Pauses internal WebView state and animations |
| `onResume()` | Resumes state paused by `onPause()` |
| `pauseTimers()` | Globally pauses layout, parsing, and JS timers across all WebViews |
| `resumeTimers()` | Resumes timers paused by `pauseTimers()` |
| `pageUp(top)` | Scrolls up half a page (or to the top if `top` is `true`); returns whether scrolling occurred |
| `pageDown(bottom)` | Scrolls down half a page (or to the bottom if `bottom` is `true`); returns whether scrolling occurred |
| `flingScroll(vx, vy)` | Starts a fling scroll at `(vx, vy)` pixels per second |
| `zoomIn()` | Zooms in; returns whether further zoom change occurred |
| `zoomOut()` | Zooms out; returns whether further zoom change occurred |
| `zoomBy(zoomFactor)` | Scales the page by `zoomFactor` |
| `findAllAsync(find)` | Asynchronously finds and highlights matches for `find` |
| `findNext(forward)` | Jumps to the next (`true`) or previous (`false`) match |
| `evaluateJavascript(script, resultCallback?)` | Asynchronously evaluates JS in the page and passes the JSON-encoded result string to `resultCallback` |
| `createWebMessageChannel()` | Creates a linked pair `[port1, port2]` of [`WebMessagePort`](web-message-port.md) objects |
| `postWebMessage(message, targetOrigin)` | Posts a [`WebMessage`](web-message.md) to the page, optionally transferring ports |

## Events

| Event | Event class | When dispatched |
| --- | --- | --- |
| `overrideurlloading` | [`WebResourceRequestEvent`](web-resource-request-event.md) | Dispatched **synchronously** before loading a new URL; call `event.preventDefault()` to cancel navigation |
| `pagestarted` | [`WebViewPageEvent`](web-view-page-event.md) | The main document starts loading |
| `pagecommitvisible` | [`WebViewPageEvent`](web-view-page-event.md) | Visual state for the new page is committed to the compositor |
| `pagefinished` | [`WebViewPageEvent`](web-view-page-event.md) | The main document finishes loading |
| `receivederror` | [`WebViewErrorEvent`](web-view-error-event.md) | A loading or network error occurs |
| `receivedhttperror` | [`WebViewHttpErrorEvent`](web-view-http-error-event.md) | An HTTP status code `>= 400` is returned |
| `renderprocessgone` | [`WebViewRenderProcessGoneEvent`](web-view-render-process-gone-event.md) | Dispatched **synchronously** when the renderer process exits or crashes; call `event.preventDefault()` if handled |
| `receivedtitle` | [`WebViewTitleEvent`](web-view-title-event.md) | The page title changes |
| `progresschanged` | [`WebViewProgressEvent`](web-view-progress-event.md) | Page loading progress changes (0–100) |
| `consolemessage` | [`WebViewConsoleMessageEvent`](web-view-console-message-event.md) | The web page logs to the console |
| `createwindow` | [`WebViewCreateWindowEvent`](web-view-create-window-event.md) | The web page asks to open a new window |
| `closewindow` | [`Event`](event.md) | The web page asks to close its window |

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const act = e.activity;
  const web = new WebView(act);
  web.layoutParams = new LayoutParams(-1, -1);
  act.setContentView(web);

  web.settings.javaScriptEnabled = true;

  web.addEventListener('overrideurlloading', (ev) => {
    if (!ev.url.startsWith('https://')) ev.preventDefault();
  });
  web.addEventListener('pagefinished', () => {
    web.evaluateJavascript('document.title', (res) => {
      console.log('title JSON:', res);
    });
  });

  web.loadUrl('https://example.com/');
});
```

## Corresponding Android API

`android.webkit.WebView`, `android.webkit.WebViewClient`, `android.webkit.WebChromeClient`.

## See also

- [`WebSettings`](web-settings.md)
- [`CookieManager`](cookie-manager.md)
- [`WebStorage`](web-storage.md)
- [`WebMessage`](web-message.md)
- [`WebMessagePort`](web-message-port.md)
- [Displaying web pages](../guides/web-pages.md)
