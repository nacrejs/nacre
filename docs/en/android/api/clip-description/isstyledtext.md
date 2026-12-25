---
type: reference
native: "android.content.ClipDescription#isStyledText"
---

# `ClipDescription`: `isStyledText` property

The read-only **`isStyledText`** property says whether the first item of this content is styled text: the app that put it on the clipboard gave the text styles such as bold or color.

## Value

A boolean, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- `true`: the text of the first item has styles. `false`: it doesn't.
- `null`: unknown. It is `null` for one created with [`new ClipData()`](../clip-data/constructor.md) that hasn't been on the clipboard, and also for one read from the clipboard on Android 11.
- From Android 12, one read from the clipboard is `true` or `false`. Plain text this app put there reads back `false`.

## Examples

```js
const d = application.clipboardManager.primaryClipDescription;
console.log(d?.isStyledText);
```

**Result**: From Android 12, it prints `false` when the clipboard holds plain text; when the clipboard is empty it prints `undefined`. On Android 11 it prints `null` when the clipboard has content.

## Corresponding Android API

`ClipDescription.isStyledText()`, available from Android 12.

## See also

- [`mimeTypes`](mimetypes.md)
