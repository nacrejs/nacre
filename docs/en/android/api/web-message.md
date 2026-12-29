---
type: reference
native: android.webkit.WebMessage
---

# `WebMessage`

**`WebMessage`** encapsulates a message payload and optional transferred [`WebMessagePort`](web-message-port.md) instances passed through [`WebView.postWebMessage()`](web-view.md#instance-methods) or [`WebMessagePort.postMessage()`](web-message-port.md#instance-methods).

## Constructor

```js
new WebMessage(data, ports?)
```

- `data`: `string | null`. Passing `null` or `undefined` stores `null`; other values are coerced to string. At least 1 argument is required (`TypeError`).
- `ports` (optional): `readonly WebMessagePort[] | null`. Every element must be a [`WebMessagePort`](web-message-port.md) instance (`TypeError`).

## Instance properties

| Property | Description |
| --- | --- |
| `data` <small>read-only</small> | String payload or `null` |
| `ports` <small>read-only</small> | Frozen array of transferred [`WebMessagePort`](web-message-port.md) objects, or `null` |

## Corresponding Android API

`android.webkit.WebMessage`.

## See also

- [`WebMessagePort`](web-message-port.md)
- [Exchanging messages between a web page and the app](../guides/web-page-messaging.md)
