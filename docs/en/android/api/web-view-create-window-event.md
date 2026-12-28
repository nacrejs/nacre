---
type: reference
---

# `WebViewCreateWindowEvent`

Event object for [`createwindow`](web-view.md#events) on [`WebView`](web-view.md), dispatched when the page requests a new window (requires `settings.supportMultipleWindows = true`).

**Inheritance**: [`Event`](event.md) → `WebViewCreateWindowEvent`

## Constructor

```js
new WebViewCreateWindowEvent(type, init?)
```

## Instance properties

| Property | Description |
| --- | --- |
| `isDialog` <small>read-only</small> | Whether the new window should appear as a dialog |
| `isUserGesture` <small>read-only</small> | Whether the request originated from a user gesture |

## Corresponding Android API

`WebChromeClient.onCreateWindow()`.

## See also

- [`WebView`](web-view.md)
- [`WebSettings`](web-settings.md)
