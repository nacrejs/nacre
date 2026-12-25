---
type: reference
native: "android.webkit.WebView#stopLoading"
---

# `WebContents`: `stop()` method

The **`stop()`** method stops the load in progress.

## Syntax

```
stop()
```

### Parameters

None.

### Return value

None (`undefined`).

For a [`loadURL()`](loadurl.md) or [`loadFile()`](loadfile.md) that hasn't finished, the `Promise` rejects with a `DOMException` whose `name` is `'AbortError'`. The load that was stopped doesn't dispatch [`did-finish-load`](did-finish-load-event.md); it dispatches [`did-stop-loading`](did-stop-loading-event.md). When no load is in progress, it does nothing.

### Exceptions

**`DOMException`**

`name` is `InvalidStateError`:

- The `WebView` hasn't been put in an activity yet: `Failed to execute 'stop': the view is not attached to an activity`.
- The web page is already destroyed: `Failed to execute 'stop' on 'WebContents': the web contents is destroyed`.
- The web page's process is gone: `Failed to execute 'stop' on 'WebContents': the web page's process is gone; create a new WebView`.

## Examples

```js
/** @param {WebContents} contents */
function startAndStop(contents) {
  const loading = contents.loadURL('https://example.com/large-page');
  setTimeout(() => contents.stop(), 300);
  loading.catch((err) => console.log(err.name));
}
```

**Result**: If loading hasn't finished at 300 milliseconds, the console prints `AbortError`.

## Corresponding Android API

`WebView.stopLoading()`. The shape follows Electron's `contents.stop()`.

## See also

- [`loadURL()`](loadurl.md)
- [`isLoading()`](isloading.md)
