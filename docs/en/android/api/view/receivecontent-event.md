---
type: reference
native: "android.view.OnReceiveContentListener#onReceiveContent"
---

# `View`: `receivecontent` event

The **`receivecontent`** event fires when the view receives a piece of content: the user pasted, the keyboard (input method) sent an image, the user dragged content in and dropped it, or code called [`performReceiveContent()`](performreceivecontent.md). Listeners can handle part or all of it, and what is left goes to the view's own handling. It fires only when [`receiveContentMimeTypes`](receivecontentmimetypes.md) isn't empty.

> **Note**: This event exists only from Android 12. On Android 11 views don't have `receiveContentMimeTypes`, so it never fires.

## Syntax

```
view.addEventListener('receivecontent', (event) => { })
```

## Event object

[`ReceiveContentEvent`](../receive-content-event.md). `type` is `'receivecontent'` and `target` is this view. It also carries these fields:

| Field | Type | Meaning |
| --- | --- | --- |
| [`clip`](../receive-content-event/clip.md) | [`ClipData`](../clip-data.md) | The content received. Read-only |
| [`source`](../receive-content-event/source.md) | string | Where the content came from, such as `'clipboard'` or `'inputMethod'`. Read-only |
| [`isPlainTextRequested`](../receive-content-event/isplaintextrequested.md) | boolean | Whether the user asked to paste as plain text. Read-only |
| [`linkUri`](../receive-content-event/linkuri.md) | string or `null` | The web address that came with the content. Read-only |
| [`remaining`](../receive-content-event/remaining.md) | `ClipData` or `null` | The part left for the view's own handling. Writable; starts as `clip` |

It can't be canceled: `cancelable` is `false`, and `preventDefault()` has no effect. To keep the view from handling part of the content, don't leave that part in `remaining`: writing `null` means you handled all of it yourself.

## When it fires

- It fires on the spot, when the view receives the content. After all listeners have run, what is left in `remaining` goes to the view's own handling: [`EditText`](../edit-text.md) inserts the text, and a plain view takes nothing.
- It fires when the user pastes into a text field; `source` is `'clipboard'`.
- It fires when the keyboard sends an image or GIF; `source` is `'inputMethod'`, and the items in `clip` are `content://` addresses, read with [`application.contentResolver`](../application/contentresolver.md).
- It fires when the user drags content onto the view and drops it; `source` is `'dragAndDrop'`.
- When code calls [`performReceiveContent()`](performreceivecontent.md), it fires inside the call.
- The content dispatched isn't limited to the types in `receiveContentMimeTypes`: with `['image/*']` written, pasting text also fires it. Decide by the type of the content whether to handle it, and leave what you don't handle in `remaining`.
- The user typing doesn't fire it. For changes made by typing, see the [`beforeinput`](../edit-text/beforeinput-event.md) event of `EditText`.
- Listeners can be added while the view is free, and start receiving the event once the view is in an activity and `receiveContentMimeTypes` isn't empty.
- Writing `remaining` only matters while the listener is running. Reading an image happens in the background, so first decide which content you handle yourself and write `remaining`, then start reading.
- When the keyboard sends an image, the permission to read it comes to this app together with the content. Call `read()` inside the listener; don't store the address to read it later.

## Examples

### A text field that takes images from the keyboard

```js
const field = new EditText();
if ('receiveContentMimeTypes' in View.prototype) {
  field.receiveContentMimeTypes = ['image/*'];
  field.addEventListener('receivecontent', (e) => {
    const resolver = application.contentResolver;
    const rest = [];
    for (const item of e.clip.items) {
      const type = item.uri === null ? null : resolver.getType(item.uri);
      if (item.uri === null || type === null || !type.startsWith('image/')) {
        rest.push(item);
        continue;
      }
      resolver.read(item.uri)
        .then((blob) => console.log('Received an image', blob.type, blob.size))
        .catch((err) => console.log('Could not read', err.name));
    }
    if (rest.length === e.clip.items.length) return;
    e.remaining = rest.length === 0 ? null : new ClipData({ items: rest });
  });
}
```

**Effect**

- After the text field is put in an activity, when the user sends a GIF from the keyboard: the console prints `Received an image image/gif` and the number of bytes, and nothing is inserted in the text field.
- When the user pastes text: the text is inserted in the text field as usual.

### See what was pasted

```js
const field = new EditText();
if ('receiveContentMimeTypes' in View.prototype) {
  field.receiveContentMimeTypes = ['text/*'];
  field.addEventListener('receivecontent', (e) => {
    console.log(e.source, e.clip.items[0].text);
  });
}
```

**Effect**: After the text field is put in an activity, when the user pastes `pasted` into it, the console prints `clipboard pasted`, and `pasted` is inserted in the text field.

## Corresponding Android API

`OnReceiveContentListener.onReceiveContent(view, payload)` of the listener installed with `View.setOnReceiveContentListener(mimeTypes, listener)`. `payload` is a `ContentInfo`, and its contents are the event's fields; Java's return value is written as `remaining`. Java gives the types and the listener in one call; here the types are [`receiveContentMimeTypes`](receivecontentmimetypes.md), and the listener is added with `addEventListener()`.

## See also

- [`ReceiveContentEvent`](../receive-content-event.md): the event object
- [`receiveContentMimeTypes`](receivecontentmimetypes.md): which types are taken
- [`performReceiveContent()`](performreceivecontent.md): hand the view content from code
- [`ContentResolver`](../content-resolver.md): read the images received
