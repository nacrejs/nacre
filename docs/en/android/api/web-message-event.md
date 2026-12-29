---
type: reference
native: android.webkit.WebMessage
---

# `WebMessageEvent`

Event object for [`message`](web-message-port.md#events) on [`WebMessagePort`](web-message-port.md), carrying the received message payload and any transferred ports.

**Inheritance**: [`Event`](event.md) → `WebMessageEvent`

## Constructor

```js
new WebMessageEvent(type, init?)
```

## Instance properties

| Property | Description |
| --- | --- |
| `data` <small>read-only</small> | String payload or `null` |
| `ports` <small>read-only</small> | Frozen array of transferred [`WebMessagePort`](web-message-port.md) objects |

## Corresponding Android API

`android.webkit.WebMessage` (from `WebMessagePort.WebMessageCallback.onMessage()`).

## See also

- [`WebMessagePort`](web-message-port.md)
- [`WebMessage`](web-message.md)
