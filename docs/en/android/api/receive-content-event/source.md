---
type: reference
native: "android.view.ContentInfo#getSource"
---

# `ReceiveContentEvent`: `source` property

The read-only **`source`** property says where the content came from: pasted by the user, sent by the keyboard, dragged in, or handed over by the app's own code.

## Value

One of the strings below:

| Value | Where the content came from |
| --- | --- |
| `'app'` | The app's own code called [`performReceiveContent()`](../view.md#instance-methods) without giving `source` |
| `'clipboard'` | The user pasted the content on the clipboard |
| `'inputMethod'` | Sent by the keyboard (input method), for example an image or GIF the user picked in the keyboard |
| `'dragAndDrop'` | The user dragged the content onto the view and dropped it |
| `'autofill'` | Filled in by an autofill service |
| `'processText'` | The result handed back by a text action (such as translation) the user picked in the menu after selecting text |

- Read-only. Assigning to it throws `TypeError`.
- When the user pastes, it is `'clipboard'`.
- Dispatched by [`performReceiveContent()`](../view.md#instance-methods): the `source` that was passed in, or `'app'` when none was passed.
- Created with [`new`](constructor.md): the value that was given, or `'app'` when omitted.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  if (Build.VERSION.SDK_INT >= 31) {
    field.receiveContentMimeTypes = ['text/*'];
    field.addEventListener('receivecontent', (ev) => {
      if (ev.source === 'clipboard') console.log('The user pasted');
    });
  }
  e.activity.setContentView(field);
});
```

**Effect**: After the text field is put in an activity, when the user pastes into it, the console prints `The user pasted`.

## Corresponding Android API

`ContentInfo.getSource()`. Java uses integer constants; here they are strings: `ContentInfo.SOURCE_CLIPBOARD` is written `'clipboard'`, `SOURCE_INPUT_METHOD` is written `'inputMethod'`, and so on.

## See also

- [`ReceiveContentEvent`](../receive-content-event.md)
- [`performReceiveContent()`](../view.md#instance-methods): give `source` when handing over content yourself
