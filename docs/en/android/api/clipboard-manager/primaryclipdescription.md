---
type: reference
native: "android.content.ClipboardManager#getPrimaryClipDescription"
---

# `ClipboardManager`: `primaryClipDescription` property

The read-only **`primaryClipDescription`** property describes what the current content of the system clipboard is: its label, MIME types and when it was put there. It doesn't fetch the content itself.

## Value

A [`ClipDescription`](../clip-description.md), or `null`.

- Readable: yes. It reads `null` when the clipboard is empty. Every read asks the system and gives a new `ClipDescription`.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't fetch the content on the clipboard, so reading it doesn't show the user the notice that this app read the clipboard.
- When the content on the clipboard changes, [`primaryclipchange`](primaryclipchange-event.md) is dispatched; read it again to get the new description.

To decide whether to show a "Paste" button, reading it is enough: when it isn't `null` and [`mimeTypes`](../clip-description/mimetypes.md) contains `'text/plain'` or `'text/html'`, there is text on the clipboard.

## Examples

### Show "Paste" only when the clipboard has text

```js
application.addEventListener('activitycreate', (e) => {
  const cm = application.clipboardManager;
  const paste = new TextView(e.activity);
  paste.text = 'Paste';

  function update() {
    const d = cm.primaryClipDescription;
    const hasText = d !== null && (d.mimeTypes.includes('text/plain') || d.mimeTypes.includes('text/html'));
    paste.visibility = hasText ? 'visible' : 'gone';
  }

  update();
  cm.addEventListener('primaryclipchange', update);
  e.activity.setContentView(paste);
});
```

**Effect**: "Paste" is shown while the clipboard has text; after the clipboard is cleared it takes up no space.

## Corresponding Android API

`ClipboardManager.getPrimaryClipDescription()`. Java's `hasPrimaryClip()` is written as `cm.primaryClipDescription !== null`.

## See also

- [`ClipDescription`](../clip-description.md)
- [`primaryClip`](primaryclip.md): fetch the content itself
