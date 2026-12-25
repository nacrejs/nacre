---
type: reference
---

# `WebContents`: `destroyed` event

The **`destroyed`** event is dispatched after the web page has been destroyed.

## Syntax

```
contents.addEventListener('destroyed', (event) => {})
```

## Event object

[`Event`](../event.md), with no fields besides `type` and `target`. It can't be canceled.

## When it is dispatched

- After you call [`close()`](close.md), once, on the turn after `close()` returns. At the moment `close()` is called, `isDestroyed()` is already `true`.
- When the activity the `WebView` was used in is destroyed, the web page is destroyed with it and the event is dispatched once too.

It is dispatched at most once per web page. Calling `close()` again after the page is destroyed doesn't dispatch it again.

## Examples

```js
/** @param {WebView} web */
function removeWhenDestroyed(web) {
  web.webContents.addEventListener('destroyed', () => {
    const parent = web.parent;
    if (parent instanceof ViewGroup) parent.removeView(web);
  });
}
```

**Effect**: After the web page is destroyed, the now-empty `WebView` is removed from its parent view.

## Corresponding Android API

Java has no corresponding callback. The event name follows Electron's `destroyed`.

## See also

- [`close()`](close.md)
- [`isDestroyed()`](isdestroyed.md)
