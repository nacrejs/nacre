---
type: reference
---

# `WebViewProgressEvent`

Event object for [`progresschanged`](web-view.md#events) on [`WebView`](web-view.md), reporting page loading progress from 0 to 100.

**Inheritance**: [`Event`](event.md) → `WebViewProgressEvent`

## Constructor

```js
new WebViewProgressEvent(type, init?)
```

## Instance properties

| Property | Description |
| --- | --- |
| `progress` <small>read-only</small> | Current page load percentage (0 to 100) |

## Corresponding Android API

`WebChromeClient.onProgressChanged()`.

## See also

- [`WebView`](web-view.md)
