---
type: reference
native: "android.webkit.RenderProcessGoneDetail#didCrash"
---

# `WebContentsRenderProcessGoneEvent`: `reason` property

The **`reason`** property says why the process that displays the web page is gone.

## Value

A string, one of the following two:

| Value | Meaning |
| --- | --- |
| `'crashed'` | The process crashed |
| `'killed'` | The system ended it to reclaim memory |

- Read-only. Assigning to it throws `TypeError`.
- Either way, this web page can't be used again; to keep displaying content, create a new `WebView`.
- When the event is created with [`new`](constructor.md) without it, it is `'crashed'`.

## Examples

```js
/** @param {WebContents} contents */
function countCrashes(contents) {
  let crashes = 0;
  contents.addEventListener('render-process-gone', (e) => {
    if (e.reason === 'crashed') crashes += 1;
    console.log('The web page process is gone', e.reason, 'crash count', crashes);
  });
}
```

**Effect**: when the web page's process is gone, the console prints the reason; crashes are counted separately.

## Corresponding Android API

`RenderProcessGoneDetail.didCrash()`: `true` is `'crashed'`, and `false` is `'killed'`.

## See also

- [`WebContentsRenderProcessGoneEvent`](../web-contents-render-process-gone-event.md)
- [`render-process-gone`](../web-contents/render-process-gone-event.md)
- [Recovering after a web page crashes](../../guides/web-pages.md#recovering-after-the-pages-process-is-gone)
