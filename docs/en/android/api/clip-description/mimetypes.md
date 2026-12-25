---
type: reference
native: "android.content.ClipDescription#getMimeType"
---

# `ClipDescription`: `mimeTypes` property

The read-only **`mimeTypes`** property lists the formats of the data in this content, as MIME types. A MIME type is a string that names a data format, such as `'text/plain'`.

## Value

A frozen array of strings, in order of first appearance, without repeats.

- Readable: yes. The same `ClipDescription` returns the same array on every read.
- Writable: no. Assigning to it throws `TypeError`, and the array can't be changed.
- For one created with [`new ClipData()`](../clip-data/constructor.md), they are worked out from the items, and only these three appear:

| MIME type | Which items |
| --- | --- |
| `'text/plain'` | Items with only `text` |
| `'text/html'` | Items with `htmlText` |
| `'text/uri-list'` | Items with `uri` |

- For one read from the clipboard: they are what the app that put it there wrote. Content another app put there may have other types, such as `'image/png'`.

## Examples

### Tell whether the clipboard has text

```js
const d = application.clipboardManager.primaryClipDescription;
const hasText = d !== null && d.mimeTypes.some((t) => t === 'text/plain' || t === 'text/html');
console.log(hasText);
```

**Result**: Prints `true` when the clipboard has text.

## Corresponding Android API

`ClipDescription.getMimeTypeCount()` and `getMimeType(index)`. Java's `hasMimeType(type)` is written as `mimeTypes.includes(type)`.

## See also

- [`items`](../clip-data/items.md): the MIME types are worked out from them
