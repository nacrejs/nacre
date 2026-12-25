---
type: reference
native: "android.content.ClipData#ClipData(android.content.ClipDescription,android.content.ClipData.Item)"
---

# `ClipData()` constructor

The **`ClipData()`** constructor creates a [`ClipData`](../clip-data.md) from a label and one or more items.

## Syntax

```
new ClipData({ label, items, isSensitive })
```

### Parameters

**`options.label`**

Optional. A label for the user saying what this is, such as `'Order number'`. A string; other values are converted with `String()`. When not given, or given as `null` or `undefined`, it is `null`.

**`options.items`**

Required. The items: an array with at least one item. Each item is an object with the three members below, at least one of them given:

| Member | Meaning |
| --- | --- |
| `text` | A piece of text |
| `htmlText` | The HTML form of that text. If you give it, you must give `text` too: apps that can't read HTML paste `text` |
| `uri` | A URL |

Each member is a string; other values are converted with `String()`, and `null` and `undefined` count as not given.

**`options.isSensitive`**

Optional. A boolean, converted with `Boolean()`; defaults to `false`. `true` means the content is a password, a code or something else that should not be shown: from Android 13, the "copied" preview the system shows when it is put on the clipboard doesn't show its content.

### Return value

A new `ClipData`, frozen.

- [`items`](items.md) are the items given, in order; each has the three members `text`, `htmlText` and `uri`, with `null` for those not given.
- The [`mimeTypes`](../clip-description/mimetypes.md) of [`description`](description.md) are worked out from the items: an item with `htmlText` counts as `'text/html'`, an item with only `text` counts as `'text/plain'`, and an item with `uri` counts as `'text/uri-list'`. In order of first appearance, without repeats.
- It hasn't been on the clipboard yet, so the [`timestamp`](../clip-description/timestamp.md) and [`isStyledText`](../clip-description/isstyledtext.md) of `description` are `null`, and [`isRemoteDevice`](../clip-description/isremotedevice.md) is `false`.

### Exceptions

**`TypeError`**

- No argument: `Failed to construct 'ClipData': 1 argument required, but only 0 present.`
- The argument isn't an object, such as a string: `Failed to construct 'ClipData': the argument is not an object.`
- `items` not given: `Failed to construct 'ClipData': required member items is undefined.`
- `items` isn't an array: `Failed to construct 'ClipData': items must be an array, got "abc"`
- `items` is an empty array: `Failed to construct 'ClipData': items must not be empty`
- An item isn't an object: `Failed to construct 'ClipData': items[0]: expected an object, got "x"`
- An item has none of the three members: `Failed to construct 'ClipData': items[0]: an item needs text, htmlText or uri`
- An item has `htmlText` but no `text`: `Failed to construct 'ClipData': items[0]: htmlText needs text too (the plain text for receivers that do not read HTML)`

## Examples

### A piece of text

```js
const clip = new ClipData({ label: 'Order number', items: [{ text: 'A-1024' }] });
console.log(clip.description.label, clip.description.mimeTypes.join(','), JSON.stringify(clip.items[0]));
```

**Result**: The console prints `Order number text/plain {"text":"A-1024","htmlText":null,"uri":null}`.

### Several items

```js
const clip = new ClipData({
  items: [{ text: 'One' }, { text: 'Two', htmlText: '<i>Two</i>' }, { uri: 'https://example.com/' }],
});
console.log(clip.description.mimeTypes.join(','));
```

**Result**: The console prints `text/plain,text/html,text/uri-list`.

### Mark a code as sensitive

```js
application.clipboardManager.primaryClip = new ClipData({
  label: 'Verification code',
  items: [{ text: '123456' }],
  isSensitive: true,
});
```

**Effect**: From Android 13, `123456` doesn't appear in the "copied" preview the system shows.

## Corresponding Android API

In Java you first create a `ClipDescription(label, mimeTypes)`, then `new ClipData(description, item)`, and add further items with `addItem()`; `ClipData.newPlainText()`, `newHtmlText()` and `newRawUri()` are shorthands for a single item. Here one constructor covers all of them, and the MIME types are worked out automatically. `isSensitive: true` corresponds to putting `ClipDescription.EXTRA_IS_SENSITIVE` in the description's extras.

## See also

- [`ClipboardManager.primaryClip`](../clipboard-manager/primaryclip.md): put it on the clipboard
- [`items`](items.md), [`description`](description.md)
