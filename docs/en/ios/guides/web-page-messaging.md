# Messaging between a web page and the app

This guide explains how a web page and the app communicate using native WebKit APIs: the app injects scripts and registers handlers with [`WKUserScript`](../api/wk-user-script.md) and [`WKUserContentController`](../api/wk-user-content-controller.md), the web page calls `window.webkit.messageHandlers.<name>.postMessage(...)`, and the app replies or pushes updates via [`evaluateJavaScript()`](../api/wk-web-view.md#instance-methods).

## Recommended practices

- **Configure `WKUserContentController` before constructing `WKWebView`.** Attach scripts and message handlers to [`WKWebViewConfiguration.userContentController`](../api/wk-web-view-configuration.md).
- **Validate every message on the app side.** Any script running inside the loaded origin can call `webkit.messageHandlers`; check `event.name`, `event.isMainFrame`, `event.webView?.URL`, and `event.body`.
- **Combine with `beforenavigate` to restrict destinations.** Prevent navigating away to untrusted origins that could still reach registered handlers.

## Sending messages from the web page to the app

```js
const ucc = new WKUserContentController();
ucc.addUserScript(new WKUserScript(
  'window.notifyApp = (payload) => window.webkit.messageHandlers.bridge.postMessage(payload);',
  { injectionTime: 'atDocumentStart', forMainFrameOnly: true },
));
ucc.addScriptMessageHandler('bridge');

ucc.addEventListener('scriptmessage', (event) => {
  if (!event.isMainFrame || event.name !== 'bridge') return;
  console.log('message from page:', event.body);
});

const config = new WKWebViewConfiguration();
config.userContentController = ucc;

const web = new WKWebView(config);
web.loadHTMLString('<button onclick="window.notifyApp({ action: \'share\', id: 42 })">Share</button>');
```

`event` is a [`WKScriptMessageEvent`](../api/wk-script-message-event.md) carrying `name`, `body`, `webView`, and `isMainFrame`.

## Replying or pushing data from the app to the web page

WebKit script messages are one-way; call back into the page using `evaluateJavaScript()` to invoke a page handler or dispatch a DOM event:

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
