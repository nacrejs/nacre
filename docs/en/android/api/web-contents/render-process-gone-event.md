---
type: reference
native: "android.webkit.WebViewClient#onRenderProcessGone"
---

# `WebContents`: `render-process-gone` event

The **`render-process-gone`** event is dispatched when the process that displays the web page is gone: the process crashed, or the system ended it to reclaim memory.

## Syntax

```
contents.addEventListener('render-process-gone', (event) => {})
```

## Event object

[`WebContentsRenderProcessGoneEvent`](../web-contents-render-process-gone-event.md), which has one field besides `type` and `target`:

| Field | Type | Meaning |
| --- | --- | --- |
| [`reason`](../web-contents-render-process-gone-event/reason.md) | string | `'crashed'`: it crashed; `'killed'`: it was ended by the system |

It can't be canceled.

## When it is dispatched

The web page runs in a separate process, and the event is dispatched when this process is gone. The app keeps running and doesn't exit with it. After it is dispatched:

- [`isCrashed()`](iscrashed.md) is `true`.
- This web page can't be used again: actions such as loading, running scripts, and `reload()` throw `InvalidStateError` immediately; see [When the web page's process is gone](../web-contents.md#when-the-web-pages-process-is-gone).
- A `loadURL()` or `executeJavaScript()` that hasn't finished rejects with `AbortError`.

## Examples

```js
/** @param {WebView} web @param {string} url */
function keepAlive(web, url) {
  web.webContents.addEventListener('render-process-gone', () => {
    const parent = web.parent;
    if (!(parent instanceof ViewGroup)) return;
    const index = parent.children.indexOf(web);
    parent.removeView(web);

    const fresh = new WebView();
    fresh.layout = web.layout;
    parent.addView(fresh, { index });
    fresh.webContents.loadURL(url).catch(() => {});
    keepAlive(fresh, url);
  });
}
```

**Effect**: When the web page's process is gone, the original `WebView` is replaced by a new one in the same position, which loads the same address again. The web page's earlier state (a half-filled form, variables in scripts) isn't restored.

## Corresponding Android API

`WebViewClient.onRenderProcessGone(WebView, RenderProcessGoneDetail)`. The runtime returns `true`, so the system doesn't end the app along with it. `reason` comes from `detail.didCrash()`. The event name follows Electron's `render-process-gone`.

## See also

- [`WebContentsRenderProcessGoneEvent`](../web-contents-render-process-gone-event.md)
- [Recovering after a web page's process is gone](../../guides/web-pages.md#recovering-after-the-pages-process-is-gone)
