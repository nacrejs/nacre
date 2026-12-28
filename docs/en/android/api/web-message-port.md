---
type: reference
native: android.webkit.WebMessagePort
---

# `WebMessagePort`

**`WebMessagePort`** represents a native endpoint of an HTML5 `MessageChannel` created in pairs by [`webView.createWebMessageChannel()`](web-view.md#instance-methods). Transfer one port to the page with [`postWebMessage()`](web-view.md#instance-methods) and exchange messages on the retained port.

**Inheritance**: [`EventTarget`](event-target.md) → `WebMessagePort`

## Constructor

Cannot be constructed with `new` (`TypeError`). Obtain `[port1, port2]` from `webView.createWebMessageChannel()`.

## Instance methods

| Method | Description |
| --- | --- |
| `postMessage(message)` | Posts a [`WebMessage`](web-message.md) to the entangled remote port |
| `close()` | Closes the port so no further messages are sent or received |

## Events

| Event | Event class | When dispatched |
| --- | --- | --- |
| `message` | [`WebMessageEvent`](web-message-event.md) | A message arrives from the entangled port; adding the first listener installs the native callback |

## Examples

```js
const [port1, port2] = web.createWebMessageChannel();
port1.addEventListener('message', (ev) => {
  console.log('from page:', ev.data);
});
web.postWebMessage(new WebMessage('init', [port2]), 'https://example.com');
```

## Corresponding Android API

`android.webkit.WebMessagePort`.

## See also

- [`WebMessage`](web-message.md)
- [`WebMessageEvent`](web-message-event.md)
- [Exchanging messages between a web page and the app](../guides/web-page-messaging.md)
