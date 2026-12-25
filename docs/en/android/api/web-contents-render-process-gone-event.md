---
type: reference
native: android.webkit.RenderProcessGoneDetail
---

# `WebContentsRenderProcessGoneEvent`

**`WebContentsRenderProcessGoneEvent`** represents the process that displays the web page being gone.

The [`render-process-gone`](web-contents/render-process-gone-event.md) event of [`WebContents`](web-contents.md) is this class. After it, the web page can't be used again; to keep displaying content, create a new `WebView`.

**Inheritance**: [`Event`](event.md) → `WebContentsRenderProcessGoneEvent`

## Constructor

[`WebContentsRenderProcessGoneEvent()`](web-contents-render-process-gone-event/constructor.md)

Creates a `WebContentsRenderProcessGoneEvent`. The runtime creates one itself when it fires `render-process-gone`; app code can use it to build an event object and fire it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits the properties of [`Event`](event.md); the most commonly used are `type` and `target`.

| Property | Description |
| --- | --- |
| [`reason`](web-contents-render-process-gone-event/reason.md) <small>read-only</small> | `'crashed'` or `'killed'` |

This property lives on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include it. See [Events with fields](event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`WebContents`](web-contents.md) | [`render-process-gone`](web-contents/render-process-gone-event.md) |

It can't be canceled.

## Examples

```js
/** @param {WebContents} contents */
function logGone(contents) {
  contents.addEventListener('render-process-gone', (e) => {
    console.log(e.reason === 'killed' ? 'The system reclaimed the memory' : 'The web page crashed');
  });
}
```

**Effect**: when the web page's process is gone, the console prints which reason it was.

## Corresponding Android API

`android.webkit.RenderProcessGoneDetail`, the one `WebViewClient.onRenderProcessGone()` receives: when `didCrash()` is `true`, `reason` is `'crashed'`; otherwise it is `'killed'`.

## See also

- [`render-process-gone`](web-contents/render-process-gone-event.md): when it is fired
- [When the web page's process is gone](web-contents.md#when-the-web-pages-process-is-gone)
