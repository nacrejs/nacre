---
type: reference
native: "android.webkit.WebViewClient#onRenderProcessGone"
---

# `WebContents`: `isCrashed()` method

The **`isCrashed()`** method returns whether the process that displays this web page is already gone.

## Syntax

```
isCrashed()
```

### Parameters

None.

### Return value

A boolean. After [`render-process-gone`](render-process-gone-event.md) has been dispatched it is `true`, and it stays `true` from then on. At all other times it is `false`, including while the view is free.

When it is `true`, this web page can't be used again, and actions such as loading throw `InvalidStateError` immediately; see [When the web page's process is gone](../web-contents.md#when-the-web-pages-process-is-gone).

### Exceptions

None. It can also be called after the web page is destroyed.

## Examples

```js
/** @param {WebContents} contents */
function safeReload(contents) {
  if (contents.isDestroyed() || contents.isCrashed()) return false;
  contents.reload();
  return true;
}
```

**Effect**: When the web page is still usable, it reloads and returns `true`; when the web page is destroyed or its process is gone, it doesn't call `reload()` and returns `false`. While the view is free, `reload()` still throws.

## Corresponding Android API

Java has no corresponding method: it is `true` after `WebViewClient.onRenderProcessGone()` has been called. The shape follows Electron's `contents.isCrashed()`.

## See also

- [`render-process-gone`](render-process-gone-event.md)
