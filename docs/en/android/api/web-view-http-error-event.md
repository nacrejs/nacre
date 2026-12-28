---
type: reference
native: android.webkit.WebResourceResponse
---

# `WebViewHttpErrorEvent`

Event object for [`receivedhttperror`](web-view.md#events) on [`WebView`](web-view.md), dispatched when an HTTP response has a status code `>= 400`.

**Inheritance**: [`Event`](event.md) → `WebViewHttpErrorEvent`

## Constructor

```js
new WebViewHttpErrorEvent(type, init?)
```

## Instance properties

| Property | Description |
| --- | --- |
| `request` <small>read-only</small> | Associated request metadata |
| `statusCode` <small>read-only</small> | HTTP status code (`>= 400`) |
| `reasonPhrase` <small>read-only</small> | HTTP reason phrase |

## Corresponding Android API

`android.webkit.WebResourceResponse` (from `WebViewClient.onReceivedHttpError()`).

## See also

- [`WebView`](web-view.md)
- [`WebViewErrorEvent`](web-view-error-event.md)
