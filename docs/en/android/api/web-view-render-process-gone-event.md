---
type: reference
native: android.webkit.RenderProcessGoneDetail
---

# `WebViewRenderProcessGoneEvent`

Event object for [`renderprocessgone`](web-view.md#events) on [`WebView`](web-view.md). Dispatched synchronously when the underlying renderer process crashes or is killed by the system; call `event.preventDefault()` to report that the app handled the exit cleanly.

**Inheritance**: [`Event`](event.md) → `WebViewRenderProcessGoneEvent`

## Constructor

```js
new WebViewRenderProcessGoneEvent(type, init?)
```

## Instance properties

| Property | Description |
| --- | --- |
| `didCrash` <small>read-only</small> | `true` if the renderer crashed; `false` if killed by the system |
| `rendererPriorityAtExit` <small>read-only</small> | Renderer priority at exit: `'waived'`, `'bound'`, or `'important'` |

## Corresponding Android API

`android.webkit.RenderProcessGoneDetail` (from `WebViewClient.onRenderProcessGone()`).

## See also

- [`WebView`](web-view.md)
