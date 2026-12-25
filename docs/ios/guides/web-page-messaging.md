# 让网页和 App 互发消息

这一篇讲网页和 App 怎么通过 WebKit 原生能力双向通信：App 用 [`WKUserScript`](../api/wk-user-script.md) 和 [`WKUserContentController`](../api/wk-user-content-controller.md) 往网页注入脚本与注册消息通道，网页调 `window.webkit.messageHandlers.<name>.postMessage(...)` 发给 App，App 用 [`evaluateJavaScript()`](../api/wk-web-view.md#实例方法) 把结果或事件通知回网页。

## 推荐的做法

- **用 `WKUserContentController` 注册通道并注入脚本。** 在建 [`WKWebView`](../api/wk-web-view.md) 前配置好 [`WKWebViewConfiguration.userContentController`](../api/wk-web-view-configuration.md)。
- **在 App 这一侧校验所有入参和来源。** 网页里任何脚本都能调 `webkit.messageHandlers`；在 `scriptmessage` 监听里要检查 `event.name`、`event.isMainFrame`、`event.webView?.URL` 和 `event.body`。
- **配合 `beforenavigate` 限制可跳转站点。** 避免打开不可信的第三方站点后仍能触发消息通道。

## 网页发消息给 App

```js
const ucc = new WKUserContentController();
ucc.addUserScript(new WKUserScript(
  'window.notifyApp = (payload) => window.webkit.messageHandlers.bridge.postMessage(payload);',
  { injectionTime: 'atDocumentStart', forMainFrameOnly: true },
));
ucc.addScriptMessageHandler('bridge');

ucc.addEventListener('scriptmessage', (event) => {
  if (!event.isMainFrame || event.name !== 'bridge') return;
  console.log('收到网页消息:', event.body);
});

const config = new WKWebViewConfiguration();
config.userContentController = ucc;

const web = new WKWebView(config);
web.loadHTMLString('<button onclick="window.notifyApp({ action: \'share\', id: 42 })">Share</button>');
```

`event` 是 [`WKScriptMessageEvent`](../api/wk-script-message-event.md)，包含 `name`、`body`、`webView` 和 `isMainFrame`。

## App 通知或应答网页

WebKit 消息通道是单向的；App 要通知网页或回传异步结果时，直接用 `evaluateJavaScript()` 调用网页预先挂好的函数或派发 DOM 事件：

```js
ucc.addEventListener('scriptmessage', async (event) => {
  if (!event.isMainFrame || event.name !== 'bridge') return;
  const req = event.body;
  if (!req || typeof req !== 'object') return;

  const data = { ok: true, id: req.id };
  await event.webView?.evaluateJavaScript(
    'window.onAppReply && window.onAppReply(' + JSON.stringify(data) + ');',
  );
});
```
