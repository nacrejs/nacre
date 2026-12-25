---
type: reference
native: "android.content.ClipboardManager#addPrimaryClipChangedListener"
---

# `ClipboardManager`: `primaryclipchange` event

The **`primaryclipchange`** event is dispatched when the content of the system clipboard has changed: this app or another app put new content there, or the clipboard was cleared.

## Syntax

```
application.clipboardManager.addEventListener('primaryclipchange', (event) => { })
```

## Event object

An [`Event`](../event.md). `target` is `application.clipboardManager`. It can't be canceled and carries no other data. Read [`primaryClip`](primaryclip.md) or [`primaryClipDescription`](primaryclipdescription.md) for the new content.

## When it is dispatched

- This app wrote [`primaryClip`](primaryclip.md): a `ClipData`, or `null` to clear it.
- Another app put content on the clipboard.
- It is dispatched a moment later, not at the instant the clipboard changes: after the line that writes `primaryClip`, the synchronous code finishes first, and then the event arrives.
- When writing `primaryClip` threw `TypeError`, the clipboard didn't change and nothing is dispatched.
- After `removeEventListener`, it is no longer received.

## Examples

```js
const cm = application.clipboardManager;
cm.addEventListener('primaryclipchange', () => {
  const d = cm.primaryClipDescription;
  console.log(d === null ? 'Clipboard is empty' : 'Clipboard has ' + d.mimeTypes.join(', '));
});
cm.primaryClip = new ClipData({ items: [{ text: 'Hello' }] });
```

**Effect**: The console prints `Clipboard has text/plain`.

## Corresponding Android API

`ClipboardManager.addPrimaryClipChangedListener()`. The listener is registered with the system only when the first listener for this event is added in JS.

## See also

- [`primaryClip`](primaryclip.md)
- [`primaryClipDescription`](primaryclipdescription.md)
