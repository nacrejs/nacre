---
type: reference
---

# `WebContents`: `isDestroyed()` method

The **`isDestroyed()`** method returns whether this web page is already destroyed.

## Syntax

```
isDestroyed()
```

### Parameters

None.

### Return value

A boolean. After [`close()`](close.md) has been called it is `true`, right after the call, without waiting for the [`destroyed`](destroyed-event.md) event. It is also `true` after the web page was destroyed along with its activity. At all other times it is `false`, including while the view is free.

When it is `true`, apart from `isDestroyed()`, `isCrashed()`, and `close()`, the web page's methods throw `InvalidStateError` immediately.

### Exceptions

None.

## Examples

```js
const contents = new WebView().webContents;
console.log(contents.isDestroyed());
contents.close();
console.log(contents.isDestroyed());
```

**Result**: The console prints `false` first, then `true`.

## Corresponding Android API

Java has no corresponding method. The shape follows Electron's `contents.isDestroyed()`.

## See also

- [`close()`](close.md)
- [`destroyed`](destroyed-event.md)
