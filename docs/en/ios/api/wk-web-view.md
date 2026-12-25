---
type: reference
native: WKWebView
---

# `WKWebView`

**`WKWebView`** represents a native WebKit web view. Place it in a view hierarchy and load content with [`loadRequest()`](#instance-methods), [`loadFileURL()`](#instance-methods), or [`loadHTMLString()`](#instance-methods) to display and interact with web pages.

**Inheritance**: `EventTarget` → `NSObject` → `UIResponder` → [`UIView`](ui-view.md) → `WKWebView`

For displaying web pages, blocking navigations, and running JavaScript inside a page, see [Displaying web pages](../guides/web-pages.md).

## Constructor

```js
new WKWebView(configuration?)
```

- `configuration` (optional): [`WKWebViewConfiguration`](wk-web-view-configuration.md). Passing any other non-null, non-undefined value throws `TypeError`. Uses the default configuration when omitted.

## Instance properties

Also inherits all properties from [`UIView`](ui-view.md), such as `frame`, `isHidden`, and `translatesAutoresizingMaskIntoConstraints`.

| Property | Description |
| --- | --- |
| `configuration` <small>read-only</small> | The [`WKWebViewConfiguration`](wk-web-view-configuration.md) used by the view |
| `URL` <small>read-only</small> | The current main-document URL, or `null` before anything loads |
| `title` <small>read-only</small> | The current page title, or an empty string / `null` when unset |
| `isLoading` <small>read-only</small> | Whether the view is currently loading web content |
| `canGoBack` <small>read-only</small> | Whether back navigation in the history list is possible |
| `canGoForward` <small>read-only</small> | Whether forward navigation in the history list is possible |
| `scrollView` <small>read-only</small> | The [`UIScrollView`](ui-scroll-view.md) associated with the web view |

`navigationDelegate` and `UIDelegate` are managed by the runtime and are not exposed to JS; delegate callbacks are delivered as events.

## Instance methods

Also inherits all methods from [`UIView`](ui-view.md).

| Method | Description |
| --- | --- |
| `loadRequest(request)` | Loads a URL from a string, [`URL`](url.md), or [`Request`](request.md) |
| `loadFileURL(url, options)` | Loads a local HTML file. `options.allowingReadAccessToURL` is required (string or `URL`) and specifies the readable directory or file |
| `loadHTMLString(string, options?)` | Loads an HTML string directly; `options.baseURL` sets the base URL for relative links |
| `goBack()` | Navigates back one item in the back-forward list |
| `goForward()` | Navigates forward one item in the back-forward list |
| `reload()` | Reloads the current page |
| `stopLoading()` | Stops the current load; an active navigation fires [`fail`](#events) |
| `evaluateJavaScript(code)` | Evaluates a JS string in the web page and returns `Promise<unknown>` (`undefined` resolves to `undefined`; errors reject with `Error`, `OperationError`, or `TypeError` for invalid arguments) |

## Events

| Event | Event class | When it fires |
| --- | --- | --- |
| `beforenavigate` | [`WKNavigationActionEvent`](wk-navigation-action-event.md) | Fires **synchronously** before a main-frame navigation begins; call `event.preventDefault()` to cancel it |
| `start` | [`Event`](event.md) | Main-frame provisional navigation started |
| `commit` | [`WKNavigationCommitEvent`](wk-navigation-commit-event.md) | Content started arriving for the main frame, with HTTP `statusCode` (`-1` for non-HTTP loads) |
| `finish` | [`Event`](event.md) | Main-frame navigation finished |
| `fail` | [`WKNavigationFailEvent`](wk-navigation-fail-event.md) | Provisional or committed navigation failed, with `errorCode`, `errorDescription`, and `url` |
| `terminate` | [`Event`](event.md) | Web content process was terminated by the system |
| `createwebview` | [`WKNavigationActionEvent`](wk-navigation-action-event.md) | Page requested opening a new window (such as `window.open()` or `target="_blank"`) |
| `titlechange` | [`Event`](event.md) | `title` changed |

## Examples

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const web = new WKWebView();
  web.frame = page.view.bounds;
  page.view.addSubview(web);

  web.addEventListener('beforenavigate', (nav) => {
    if (!nav.url.startsWith('https://')) nav.preventDefault();
  });
  web.addEventListener('finish', () => {
    console.log('loaded:', web.title, web.URL);
  });

  web.loadRequest('https://example.com/');
});
```

## Corresponding iOS API

`WebKit.WKWebView`, `WKNavigationDelegate`, `WKUIDelegate`.

## See also

- [`WKWebViewConfiguration`](wk-web-view-configuration.md)
- [`WKUserContentController`](wk-user-content-controller.md)
- [`WKWebsiteDataStore`](wk-website-data-store.md)
- [Displaying web pages](../guides/web-pages.md)
