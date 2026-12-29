# Web Pages and Two-Way Messaging

macOS exposes pure-native [`WKWebView`](../api/wk-web-view.md) from `WebKit.framework` so you can embed live web pages or local HTML apps directly inside AppKit windows.

## Mounting `WKWebView` and Loading Content

`WKWebView` extends `NSView`, so it can serve as a window's `contentView` or sit alongside native controls in a layout:

```js
const cfg = new WKWebViewConfiguration();
const webView = new WKWebView(cfg);
win.contentView = webView;

webView.addEventListener('titlechange', () => {
  win.title = webView.title || 'Web';
});

webView.loadRequest('https://example.com/');
```

Bundle static HTML/JS assets under `assets/` and load them with `loadFileURL(url, { allowingReadAccessToURL })` or `loadHTMLString(html, { baseURL })`.

## Script Injection and Messaging

Use `WKUserContentController` to inject a `WKUserScript` and receive `WKScriptMessageEvent` messages via `scriptmessage`:

```js
const ucc = new WKUserContentController();
ucc.addUserScript(new WKUserScript(
  'window.bridge = { send: (v) => window.webkit.messageHandlers.app.postMessage(v) };',
  { injectionTime: 'atDocumentStart', forMainFrameOnly: true }
));
ucc.addScriptMessageHandler('app');
ucc.addEventListener('scriptmessage', (e) => {
  console.log('Message from page', e.name, e.body);
});
```

Call `await webView.evaluateJavaScript(code)` whenever the native app needs to invoke page JS or inspect values.

## Cookies, Storage, and Navigation Guards

- **Isolated sessions**: use `WKWebsiteDataStore.nonPersistentDataStore()` for ephemeral sessions or `WKWebsiteDataStore.dataStoreForIdentifier(id)` for isolated storage, and manage cookies via `httpCookieStore` (`WKHTTPCookieStore`) and `NSHTTPCookie`.
- **Synchronous navigation guard**: listen to `beforenavigate`, inspect `event.url`, `event.isMainFrame`, and `event.navigationType`, and call `event.preventDefault()` to cancel navigation (for example, forwarding external URLs to `NSWorkspace.sharedWorkspace().openURL(...)`).

See `examples/web/macos` for a complete runnable project.
