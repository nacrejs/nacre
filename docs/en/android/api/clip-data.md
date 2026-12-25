---
type: reference
native: android.content.ClipData
status: partial
---

# `ClipData`

**`ClipData`** represents one piece of content on the clipboard: a description ([`ClipDescription`](clip-description.md)) plus one or more items. Each item is a piece of text, a piece of HTML (with its plain text), or a URL.

A `ClipData` is a value: it can't be changed after it is created, and the object and its `items` are frozen. Create one with [`new ClipData()`](clip-data/constructor.md) and write it to [`application.clipboardManager.primaryClip`](clipboard-manager/primaryclip.md) to put it on the clipboard; reading `primaryClip` gives the one on the clipboard, a new object on every read.

**Inheritance**: no parent class.

## Constructor

[`new ClipData()`](clip-data/constructor.md): creates a `ClipData` from a label and some items. The MIME types are worked out from the items; you don't write them yourself.

## Instance properties

All read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`description`](clip-data/description.md) <small>read-only</small> | The description of this content: label, MIME types, when it was put on the clipboard |
| [`items`](clip-data/items.md) <small>read-only</small> | The items, each `{ text, htmlText, uri }` |

## Examples

### Copy formatted text

Starting from a blank app, put a piece of bold text on the clipboard. Apps that read HTML paste it in bold; other apps paste plain text.

```js
const clip = new ClipData({
  label: 'Notice',
  items: [{ text: 'Maintenance tomorrow', htmlText: '<b>Maintenance tomorrow</b>' }],
});
console.log(clip.description.mimeTypes.join(', '));
application.clipboardManager.primaryClip = clip;
```

**Effect**

- The console prints `text/html`.
- Pasting in another app gives `Maintenance tomorrow`: bold in text fields that support rich text, plain text elsewhere.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `ClipData.newPlainText(label, text)` | `new ClipData({ label, items: [{ text }] })` |
| `ClipData.newHtmlText(label, text, html)` | `new ClipData({ label, items: [{ text, htmlText: html }] })` |
| `ClipData.newRawUri(label, uri)` | `new ClipData({ label, items: [{ uri }] })` |
| `new ClipData(description, item)` then `addItem(item)` | `new ClipData({ label, items: [...] })` |
| `clip.getDescription()` | `clip.description` |
| `clip.getItemCount()`, `clip.getItemAt(i)` | `clip.items.length`, `clip.items[i]` |
| `item.getText()`, `item.getHtmlText()`, `item.getUri()` | `item.text`, `item.htmlText`, `item.uri` |

## See also

- [`ClipboardManager`](clipboard-manager.md): put it on the clipboard and read it from the clipboard
- [`ClipDescription`](clip-description.md): its description
- [`ContentResolver`](content-resolver.md): read the items in `items` whose `uri` is a `content://` address
