---
type: reference
native: "android.view.View#setOnReceiveContentListener"
---

# `View`: `receiveContentMimeTypes` property

The **`receiveContentMimeTypes`** property is which types of content the view takes beyond what it handles itself: a list of MIME types, such as `'image/*'` or `'image/gif'`. When it isn't empty, content the view receives (the user pasting, the keyboard sending an image, dragging in and dropping) first dispatches the [`receivecontent`](receivecontent-event.md) event for a listener to handle; a text field also tells the keyboard it takes these types, and the keyboard then offers features such as sending images and GIFs.

> **Note**: This property exists only from Android 12. On Android 11 views don't have it; check `'receiveContentMimeTypes' in View.prototype` before using it.

## Value

A frozen array of strings, each a MIME type.

- Readable: yes. What you read is a frozen copy: not the same array that was written, and it can't be changed.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system. Each item written is converted as a string (`String()`) first.
- Default: `[]`.
- Only JS changes it, so there is no change event.

When it isn't an empty array:

- Content the view receives first dispatches [`receivecontent`](receivecontent-event.md). The part the listener leaves in [`remaining`](../receive-content-event/remaining.md) then goes to the view's own handling.
- Content dispatched to the listener isn't limited to these types. For example, with `['image/*']` written, the user pasting text also dispatches it, and the listener has to decide by the type of the content whether to handle it.
- On a text field, the keyboard sees these types and offers to send such content; for example, with `'image/*'` written, images and GIFs in the keyboard can be sent straight in. What exactly is offered is up to the keyboard.

When it is an empty array: `receivecontent` isn't dispatched, and all content goes to the view's own handling: a text field inserts the text, and a plain view takes nothing.

How to write a type:

| Written as | Meaning |
| --- | --- |
| `'image/gif'` | One type |
| `'image/*'` | A whole category, such as all images |

It can't start with `*`: `'*/*'` isn't accepted.

### Invalid values

- Not an array: throws `TypeError`; for example, writing `'image/*'`: `receiveContentMimeTypes: expected an array of MIME types, got "image/*"`; writing `null`: `receiveContentMimeTypes: expected an array of MIME types, got null`.
- An empty string in it: throws `TypeError`, `receiveContentMimeTypes: a MIME type cannot be an empty string`.
- A type starting with `*` in it: it doesn't throw. The console prints a warning, and this whole write has no effect:

```
[Nacre] receiveContentMimeTypes: "*/*" is not accepted (a type cannot start with '*'; give 'image/*' and the like), ignored
```

In all three cases the value doesn't change.

## Examples

### Let a text field take images

```js
const field = new EditText();
if ('receiveContentMimeTypes' in View.prototype) {
  field.receiveContentMimeTypes = ['image/png', 'image/gif'];
  const types = field.receiveContentMimeTypes ?? [];
  console.log(types.join(', '), Object.isFrozen(types));
}
```

**Result**: From Android 12, the console prints `image/png, image/gif true`; on Android 11 nothing is printed.

### Writing `'*/*'`

```js
const field = new EditText();
if ('receiveContentMimeTypes' in View.prototype) {
  field.receiveContentMimeTypes = ['image/*'];
  field.receiveContentMimeTypes = ['image/png', '*/*'];
  console.log((field.receiveContentMimeTypes ?? []).join(', '));
}
```

**Result**: The console first prints the warning above, then `image/*`: the second write has no effect at all.

## Corresponding Android API

`View.setOnReceiveContentListener(mimeTypes, listener)`: Java gives the types and the listener that handles the content in one call; here the types are this property, and the listener is added with `addEventListener('receivecontent', …)`. Java passes `null` to remove the listener; here you write `[]`. Reading it corresponds to `View.getReceiveContentMimeTypes()`. Java throws `IllegalArgumentException` for a type starting with `*`; here it is a warning.

## See also

- [`receivecontent`](receivecontent-event.md): the event dispatched when content is received
- [`performReceiveContent()`](performreceivecontent.md): hand the view content from code
- [`ContentResolver`](../content-resolver.md): read the images received
