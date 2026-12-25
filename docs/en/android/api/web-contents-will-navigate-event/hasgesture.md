---
type: reference
native: "android.webkit.WebResourceRequest#hasGesture"
---

# `WebContentsWillNavigateEvent`: `hasGesture` property

The **`hasGesture`** property says whether this navigation was caused by a user tap.

## Value

A boolean.

- Read-only. Assigning to it throws `TypeError`.
- For a navigation caused by the web page's script changing `location` by itself, it is `false`.
- For a navigation caused by the user tapping a link, it is `true`.
- When the event is created with [`new`](constructor.md) without it, it is `false`.

## Examples

```js
/** @param {WebContents} contents */
function blockScriptedRedirects(contents) {
  contents.addEventListener('will-navigate', (e) => {
    if (!e.hasGesture) {
      e.preventDefault();
      console.log('The web page wants to go to', e.url);
    }
  });
}
```

**Effect**: navigations the web page's script starts by itself are blocked, and the console prints the address it was going to; when the user taps a link, it navigates as usual.

## Corresponding Android API

`WebResourceRequest.hasGesture()`.

## See also

- [`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md)
- [`will-navigate`](../web-contents/will-navigate-event.md)
