---
type: reference
native: "android.view.OnReceiveContentListener#onReceiveContent"
---

# `ReceiveContentEvent`: `remaining` property

The **`remaining`** property is the part of the content left for the view's own handling. A [`receivecontent`](../view.md#events) listener handles part or all of the content and writes what is left here; after all listeners have run, what is left goes to the view, for example a text field inserting the text.

## Value

A [`ClipData`](../clip-data.md), or `null`.

- Readable: yes.
- Writable: yes. This is the only writable property of `ReceiveContentEvent`.
- When the runtime dispatches `receivecontent`, it starts as [`clip`](clip.md), the very same object: `e.remaining === e.clip` is `true`. When created with [`new`](constructor.md) without giving `remaining`, it is `null`.

What it is when all listeners have run decides what the view receives:

| Value | What the view receives |
| --- | --- |
| Still `clip` (not written, or `e.clip` written back) | All of the content |
| `null` | Nothing: the listeners handled all of the content |
| Another `ClipData` | Only that one |

- In its own handling, [`EditText`](../edit-text.md) inserts the text; a plain [`View`](../view.md) takes nothing. Content a text field can't insert (an image, for example) is dropped.
- The part the view doesn't take either is the return value of [`performReceiveContent()`](../view.md#instance-methods).
- When several listeners all write it, the last one written is used. A listener that runs later reads the value an earlier listener wrote.
- Writing it only matters while the listener is running. Writing it after the listener has returned (after an `await`, for example) has no effect: the view has already received the content. For content that has to be read in the background (an image), write `remaining` first, then start reading.
- It can also be written on an event created with [`new`](constructor.md); writing only changes this value.

### Invalid values

Not a `ClipData` and not `null` (including `undefined`): throws `TypeError`, such as `ReceiveContentEvent.remaining must be a ClipData or null, got undefined`. After a throw the value doesn't change.

## Examples

### Handle all of it yourself

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  if (Build.VERSION.SDK_INT >= 31) {
    field.receiveContentMimeTypes = ['text/*'];
    field.addEventListener('receivecontent', (ev) => {
      console.log('Received, but not inserted');
      ev.remaining = null;
    });
  }
  e.activity.setContentView(field);
});
```

**Effect**: After the text field is put in an activity, when the user pastes into it, the console prints `Received, but not inserted`, and the content of the text field doesn't change.

### Replace it with other content

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  if (Build.VERSION.SDK_INT >= 31) {
    field.receiveContentMimeTypes = ['text/*'];
    field.addEventListener('receivecontent', (ev) => {
      const text = ev.clip.items.map((item) => item.text ?? '').join('').trim();
      ev.remaining = new ClipData({ items: [{ text }] });
    });
  }
  e.activity.setContentView(field);
});
```

**Effect**: After the text field is put in an activity, when the user pastes `  A-1024  `, what is inserted in the text field is `A-1024`, with the leading and trailing spaces removed.

## Corresponding Android API

The return value of `OnReceiveContentListener.onReceiveContent()`: in Java, returning `payload` hands all of it to the view, returning `null` means all of it was handled, and returning another part split off with `ContentInfo.partition()` hands over only that part. Here you write it to `remaining`.

## See also

- [`ReceiveContentEvent`](../receive-content-event.md)
- [`receivecontent`](../view.md#events)
- [`ClipData`](../clip-data.md): build content to hand to the view
