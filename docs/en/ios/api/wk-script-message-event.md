---
type: reference
native: WKScriptMessageEvent
---

# `WKScriptMessageEvent`

**`WKScriptMessageEvent`** represents a message sent by a web page via `postMessage()` on a handler registered with [`WKUserContentController`](wk-user-content-controller.md). It is the event class for [`scriptmessage`](wk-user-content-controller.md#events).

**Inheritance**: [`Event`](event.md) → `WKScriptMessageEvent`

## Constructor

```js
new WKScriptMessageEvent(type, init?)
```

Created by the runtime when dispatching `scriptmessage`; can also be constructed in tests and dispatched with `dispatchEvent()`.

## Instance properties

Also inherits properties from [`Event`](event.md). All properties below are read-only:

| Property | Type | Description |
| --- | --- | --- |
| `name` | `string` | Registered handler name (`WKScriptMessage.name`) |
| `body` | `unknown` | Message payload passed from the web page (JSON-safe value) |
| `webView` | [`WKWebView`](wk-web-view.md) \| `null` | Source [`WKWebView`](wk-web-view.md) |
| `isMainFrame` | `boolean` | Whether the message came from the main frame (`WKFrameInfo.isMainFrame`) |

## Examples

```js
ucc.addEventListener('scriptmessage', (e) => {
  if (!e.isMainFrame || e.name !== 'bridge') return;
  console.log(e.body, e.webView?.URL);
});
```

## Corresponding iOS API

`WebKit.WKScriptMessage`.

## See also

- [`WKUserContentController`](wk-user-content-controller.md)
- [Messaging between a web page and the app](../guides/web-page-messaging.md)
