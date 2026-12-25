---
type: reference
native: "webView:createWebViewWithConfiguration:forNavigationAction:windowFeatures:"
---

# `WebContents`: `new-window` event

The **`new-window`** event fires when the page requests opening a new window, such as tapping a link with `target="_blank"` or calling `window.open()`.

`WebView` doesn't create a new window on its own, and doesn't navigate the current page away; a listener receives the `url` and decides what to do (for example, call `loadURL()` on the current page, present a new page, or open it in the system browser).

## Syntax

```
contents.addEventListener('new-window', (event) => {})
```

## Event object

[`WebContentsNewWindowEvent`](../web-contents-new-window-event.md), with three read-only fields besides `type` and `target`:

| Field | Type | Meaning |
| --- | --- | --- |
| [`url`](../web-contents-new-window-event/url.md) | String | The URL requested to open |
| [`isMainFrame`](../web-contents-new-window-event/ismainframe.md) | Boolean | Whether the frame making the request is the main frame. `false` when triggered from an `<iframe>` |
| [`navigationType`](../web-contents-new-window-event/navigationtype.md) | String | What caused this request; see [`navigationType`](../web-contents-new-window-event/navigationtype.md) for possible values |

Not cancelable: `cancelable` is `false`. The system always leaves the original page in place regardless of whether there are listeners or what they do.

## When it fires

- When the user taps a link with `target="_blank"` or another target frame name (`target="other"`) in the page.
- When page script calls `window.open(url)` or `window.open(url, '_blank')` in a context allowed to open windows.
- Callbacks don't run synchronously at the moment the system asks; they run a little later. See [How the runtime works](../how-it-works.md).

`url` comes from the web page and is untrusted input; validate it before acting on it.

## Examples

```js
const contents = new WebView().webContents;
contents.addEventListener('new-window', (e) => {
  if (e.url.startsWith('https://')) {
    contents.loadURL(e.url);
  }
});
```

**Effect**: when the page calls `window.open('https://example.com')`, instead of dropping the request, the current `WebView` loads `https://example.com`.

## Corresponding iOS API

`WKUIDelegate`'s `webView:createWebViewWithConfiguration:forNavigationAction:windowFeatures:`. Native returns `nil` so the current page stays put while forwarding the request's URL and source info in this event.

## See also

- [`will-navigate`](will-navigate-event.md): navigation within the current window
- [`WebContentsNewWindowEvent`](../web-contents-new-window-event.md)
