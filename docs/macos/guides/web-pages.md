# 显示网页与双向通信

macOS 通过纯原生 [`WKWebView`](../api/wk-web-view.md) 在桌面窗口内渲染网页或本地 HTML 应用，不造假 Electron 接口，全部能力直接对应 WebKit 原生对象。

## 嵌入 `WKWebView` 并加载页面

`WKWebView` 继承自 `NSView`，可直接作为窗口的 `contentView` 或放进任意容器视图与原生控件混排：

```js
const cfg = new WKWebViewConfiguration();
const webView = new WKWebView(cfg);
win.contentView = webView;

webView.addEventListener('titlechange', () => {
  win.title = webView.title || 'Web';
});

webView.loadRequest('https://example.com/');
```

离线或本地构建的前端资源可随 `assets/` 打包进 App，用 `loadFileURL(url, { allowingReadAccessToURL })` 或 `loadHTMLString(html, { baseURL })` 加载。

## 注入脚本与页面 ↔ App 通信

通过 `WKUserContentController` 注册 `WKUserScript` 与脚本消息通道（`scriptmessage` 事件）：

```js
const ucc = new WKUserContentController();
ucc.addUserScript(new WKUserScript(
  'window.bridge = { send: (v) => window.webkit.messageHandlers.app.postMessage(v) };',
  { injectionTime: 'atDocumentStart', forMainFrameOnly: true }
));
ucc.addScriptMessageHandler('app');
ucc.addEventListener('scriptmessage', (e) => {
  console.log('收到网页消息', e.name, e.body);
});
```

App 主动调用页面函数或执行脚本时，使用 `await webView.evaluateJavaScript(code)`。

## Cookie、存储隔离与导航拦截

- **隔离会话**：使用 `WKWebsiteDataStore.nonPersistentDataStore()`（无痕）或 `WKWebsiteDataStore.dataStoreForIdentifier(id)`（按配置隔离持久化目录），并通过 `.httpCookieStore`（`WKHTTPCookieStore`）读写 `NSHTTPCookie`。
- **同步拦截跳转**：监听 `WKWebView` 的 `beforenavigate` 事件，判断 `event.url` / `event.isMainFrame` / `event.navigationType`，调用 `event.preventDefault()` 即可同步取消跳转（例如改用 `NSWorkspace.sharedWorkspace().openURL(...)` 在系统浏览器中打开外部链接）。

完整运行代码见示例 `examples/web/macos`。
