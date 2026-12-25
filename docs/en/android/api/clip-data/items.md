---
type: reference
native: "android.content.ClipData#getItemAt"
---

# `ClipData`: `items` property

The read-only **`items`** property is the items in this content, in order. Each item is a piece of text, a piece of HTML (with its plain text) or a URL.

## Value

A frozen array with at least one item. Each item is a frozen object with three members:

| Member | Type | Meaning |
| --- | --- | --- |
| `text` | A string or `null` | A piece of text. When there is `htmlText`, it is the plain text of the HTML |
| `htmlText` | A string or `null` | The HTML form of that text |
| `uri` | A string or `null` | A URL |

- Readable: yes. The same `ClipData` returns the same array on every read.
- Writable: no. Assigning to it throws `TypeError`; neither the array nor its items can be changed, and adding to the array throws `TypeError`.
- For one created with [`new ClipData()`](constructor.md): these are the items given to the constructor, with `null` for members not given.
- For one read from [`primaryClip`](../clipboard-manager/primaryclip.md): these are the items on the clipboard. For content another app copied, all three members may be `null` (for example, when it put another type of data there).

## Examples

### Paste the text on the clipboard

```js
const clip = application.clipboardManager.primaryClip;
const text = clip === null ? '' : clip.items.map((item) => item.text ?? item.uri ?? '').join('\n');
console.log(text);
```

**Result**: The console prints the text of each item on the clipboard, using the URL for an item without text, one item per line.

## Corresponding Android API

`ClipData.getItemCount()` and `getItemAt(index)`; each item is a `ClipData.Item`: `item.getText()`, `getHtmlText()` and `getUri()` are written as `item.text`, `item.htmlText` and `item.uri`. Java's `getText()` gives a `CharSequence`; here it is a string. `getUri()` gives a `Uri`; here it is the URL as a string.

## See also

- [`description`](description.md)
- [`new ClipData()`](constructor.md)
