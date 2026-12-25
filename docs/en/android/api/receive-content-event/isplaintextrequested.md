---
type: reference
native: "android.view.ContentInfo#getFlags"
---

# `ReceiveContentEvent`: `isPlainTextRequested` property

The read-only **`isPlainTextRequested`** property says whether the user asked to paste as plain text: without formatting such as bold, colors and links, only the text.

## Value

A boolean.

- Read-only. Assigning to it throws `TypeError`.
- `true`: the user picked an action such as "Paste as plain text" in the menu after selecting text. The content left in [`remaining`](remaining.md) for a text field is inserted by the text field as plain text.
- `false`: an ordinary paste, and content from other sources.
- Dispatched by [`performReceiveContent()`](../view/performreceivecontent.md): the `isPlainTextRequested` that was passed in, or `false` when none was passed.
- Created with [`new`](constructor.md) without giving it: `false`.

## Examples

```js
const field = new EditText();
if ('receiveContentMimeTypes' in View.prototype) {
  field.receiveContentMimeTypes = ['text/*'];
  field.addEventListener('receivecontent', (e) => {
    console.log(e.source, e.isPlainTextRequested);
  });
}
```

**Effect**: After the text field is put in an activity, when the user pastes into it the ordinary way, the console prints `clipboard false`.

## Corresponding Android API

The `ContentInfo.FLAG_CONVERT_TO_PLAIN_TEXT` bit in `ContentInfo.getFlags()`: when the bit is set, it is `true`.

## See also

- [`ReceiveContentEvent`](../receive-content-event.md)
- [`performReceiveContent()`](../view/performreceivecontent.md): give `isPlainTextRequested` when handing over content yourself
