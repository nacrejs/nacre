---
type: reference
native: android.view.ContentInfo
---

# `ReceiveContentEvent`

**`ReceiveContentEvent`** represents a view receiving a piece of content: the user pasted, the keyboard (input method) sent an image, the user dragged content in and dropped it, or the app's code called [`performReceiveContent()`](view/performreceivecontent.md).

The [`receivecontent`](view/receivecontent-event.md) event of [`View`](view.md) is a `ReceiveContentEvent`. [`clip`](receive-content-event/clip.md) is the content received, and [`source`](receive-content-event/source.md) says where it came from. A listener handles part or all of it and writes what is left to [`remaining`](receive-content-event/remaining.md); what is left goes to the view's own handling, for example a text field inserting the text.

This class exists only from Android 12. On Android 11 there is no global named `ReceiveContentEvent`, and writing it throws a `ReferenceError`; check `typeof ReceiveContentEvent !== 'undefined'` before using it.

**Inheritance**: [`Event`](event.md) → `ReceiveContentEvent`

## Constructor

[`ReceiveContentEvent()`](receive-content-event/constructor.md)

Creates a `ReceiveContentEvent`. The runtime creates it itself when it dispatches `receivecontent`; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits properties from [`Event`](event.md); the most commonly used are `type` and `target`.

| Property | Description |
| --- | --- |
| [`clip`](receive-content-event/clip.md) <small>read-only</small> | The content received |
| [`source`](receive-content-event/source.md) <small>read-only</small> | Where the content came from: pasting, the keyboard, drag and drop… |
| [`isPlainTextRequested`](receive-content-event/isplaintextrequested.md) <small>read-only</small> | Whether the user asked to paste as plain text |
| [`linkUri`](receive-content-event/linkuri.md) <small>read-only</small> | The web address that came with the content |
| [`remaining`](receive-content-event/remaining.md) | The part left for the view's own handling: the listener writes what is left here |

`remaining` is the only writable property. These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Which events are this class

| Object | Event |
| --- | --- |
| [`View`](view.md) and its subclasses | [`receivecontent`](view/receivecontent-event.md) |

It can't be canceled: `cancelable` is `false`, and `preventDefault()` has no effect. To keep the view from handling part of the content, don't leave that part in `remaining`.

## Examples

A text field reads the images it receives itself, and passes other content on to the text field as usual.

```js
const field = new EditText();
if ('receiveContentMimeTypes' in View.prototype) {
  field.receiveContentMimeTypes = ['image/*'];
  field.addEventListener('receivecontent', (e) => {
    console.log(e.source);
    const resolver = application.contentResolver;
    const rest = [];
    for (const item of e.clip.items) {
      const type = item.uri === null ? null : resolver.getType(item.uri);
      if (item.uri === null || type === null || !type.startsWith('image/')) {
        rest.push(item);
        continue;
      }
      resolver.read(item.uri)
        .then((blob) => console.log('Received', blob.type, blob.size))
        .catch((err) => console.log('Could not read', err.name));
    }
    if (rest.length === e.clip.items.length) return;
    e.remaining = rest.length === 0 ? null : new ClipData({ items: rest });
  });
}
```

**Effect**

- After the text field is put in an activity, when the keyboard sends a GIF: the console prints `inputMethod`, then `Received image/gif` and the number of bytes; nothing is inserted in the text field.
- When the user pastes some text: the console prints `clipboard`, and the text is inserted in the text field.

## Corresponding Android API

`ContentInfo`: the `payload` parameter of `OnReceiveContentListener.onReceiveContent(view, payload)`.

| Java | JS |
| --- | --- |
| `payload.getClip()` | `event.clip` |
| `payload.getSource()` (an integer) | `event.source` (a string) |
| `(payload.getFlags() & ContentInfo.FLAG_CONVERT_TO_PLAIN_TEXT) != 0` | `event.isPlainTextRequested` |
| `payload.getLinkUri()` | `event.linkUri` |
| The return value of `onReceiveContent()` | The value written to `event.remaining` |

## See also

- [`receivecontent`](view/receivecontent-event.md): when it is dispatched
- [`receiveContentMimeTypes`](view/receivecontentmimetypes.md): which types the view takes
- [`ContentResolver`](content-resolver.md): read the `content://` addresses in `clip`
- [`ClipData`](clip-data.md): the type of `clip` and `remaining`
