---
type: reference
native: android.webkit.WebResourceRequest
---

# `WebResourceRequestEvent`

Event object for the [`overrideurlloading`](web-view.md#events) event on [`WebView`](web-view.md), describing the navigation request about to load. Calling `event.preventDefault()` cancels loading the URL in the WebView.

**Inheritance**: [`Event`](event.md) → `WebResourceRequestEvent`

## Constructor

```js
new WebResourceRequestEvent(type, init?)
```

## Instance properties

| Property | Description |
| --- | --- |
| `url` <small>read-only</small> | Target request URL |
| `method` <small>read-only</small> | HTTP method (for example `'GET'` or `'POST'`) |
| `isForMainFrame` <small>read-only</small> | Whether the request targets the main frame |
| `isRedirect` <small>read-only</small> | Whether this request resulted from a server redirect |
| `hasGesture` <small>read-only</small> | Whether the request is associated with a user gesture |
| `requestHeaders` <small>read-only</small> | Frozen map of request headers (`Record<string, string>`) |

## Corresponding Android API

`android.webkit.WebResourceRequest` (from `WebViewClient.shouldOverrideUrlLoading()`).

## See also

- [`WebView`](web-view.md)
