---
type: reference
native: android.webkit.WebResourceError
---

# `WebViewErrorEvent`

Event object for [`receivederror`](web-view.md#events) on [`WebView`](web-view.md), reporting a network or resource loading error.

**Inheritance**: [`Event`](event.md) → `WebViewErrorEvent`

## Constructor

```js
new WebViewErrorEvent(type, init?)
```

## Instance properties

| Property | Description |
| --- | --- |
| `request` <small>read-only</small> | Request metadata (`url`, `method`, `isForMainFrame`, `isRedirect`, `hasGesture`, `requestHeaders`) |
| `errorCode` <small>read-only</small> | `WebViewClient` integer error code |
| `description` <small>read-only</small> | Human-readable error description |

## Corresponding Android API

`android.webkit.WebResourceError` (from `WebViewClient.onReceivedError()`).

## See also

- [`WebView`](web-view.md)
- [`WebViewHttpErrorEvent`](web-view-http-error-event.md)
