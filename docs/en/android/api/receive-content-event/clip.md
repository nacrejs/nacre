---
type: reference
native: "android.view.ContentInfo#getClip"
---

# `ReceiveContentEvent`: `clip` property

The read-only **`clip`** property is the content the view received: a [`ClipData`](../clip-data.md).

## Value

A `ClipData`: a description ([`description`](../clip-data/description.md)) plus one or more items ([`items`](../clip-data/items.md)), each with three members `text`, `htmlText` and `uri`.

- Read-only. Assigning to it throws `TypeError`.
- Every read on the same event object returns the same `ClipData`. When dispatched by the runtime, [`remaining`](remaining.md) also starts as this object.
- When the user pastes text, it is the content on the clipboard: when `pasted` is pasted, `clip.items[0].text` is `'pasted'`.
- When the keyboard sends an image or the user drags a file in, the `uri` of an item is a `content://` address, and the content has to be read with [`application.contentResolver`](../application.md#instance-properties); `description.mimeTypes` is the type of the content, such as `['image/gif']`.
- Dispatched by [`performReceiveContent()`](../view.md#instance-methods): the content is the same as what was passed in, but it isn't the same object.
- Created with [`new`](constructor.md): the `ClipData` that was given.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  if (Build.VERSION.SDK_INT >= 31) {
    field.receiveContentMimeTypes = ['text/*'];
    field.addEventListener('receivecontent', (ev) => {
      for (const item of ev.clip.items) {
        console.log(item.text, item.uri);
      }
    });
  }
  e.activity.setContentView(field);
});
```

**Effect**: After the text field is put in an activity, when the user pastes `pasted` into it, the console prints `pasted null`, and `pasted` is inserted in the text field.

## Corresponding Android API

`ContentInfo.getClip()`. Java gives an `android.content.ClipData`; here it is a frozen [`ClipData`](../clip-data.md) value.

## See also

- [`ClipData`](../clip-data.md)
- [`ContentResolver`](../content-resolver.md): read the items whose `uri` is a `content://` address
- [`remaining`](remaining.md): the part left for the view's own handling
