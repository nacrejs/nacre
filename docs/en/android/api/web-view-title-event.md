---
type: reference
---

# `WebViewTitleEvent`

Event object for [`receivedtitle`](web-view.md#events) on [`WebView`](web-view.md), reporting a new document title.

**Inheritance**: [`Event`](event.md) → `WebViewTitleEvent`

## Constructor

```js
new WebViewTitleEvent(type, init?)
```

## Instance properties

| Property | Description |
| --- | --- |
| `title` <small>read-only</small> | Updated page title string |

## Corresponding Android API

`WebChromeClient.onReceivedTitle()`.

## See also

- [`WebView`](web-view.md)
