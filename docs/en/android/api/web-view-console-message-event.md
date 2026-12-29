---
type: reference
native: android.webkit.ConsoleMessage
---

# `WebViewConsoleMessageEvent`

Event object for [`consolemessage`](web-view.md#events) on [`WebView`](web-view.md), forwarding console messages logged by the web page.

**Inheritance**: [`Event`](event.md) → `WebViewConsoleMessageEvent`

## Constructor

```js
new WebViewConsoleMessageEvent(type, init?)
```

## Instance properties

| Property | Description |
| --- | --- |
| `message` <small>read-only</small> | Console message text |
| `sourceId` <small>read-only</small> | URL or identifier of the script source |
| `lineNumber` <small>read-only</small> | Source line number |
| `messageLevel` <small>read-only</small> | Severity level: `'tip'`, `'log'`, `'warning'`, `'error'`, or `'debug'` |

## Corresponding Android API

`android.webkit.ConsoleMessage` (from `WebChromeClient.onConsoleMessage()`).

## See also

- [`WebView`](web-view.md)
