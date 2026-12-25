---
type: reference
native: "android.view.View#performReceiveContent"
---

# `View`: `performReceiveContent()` method

The **`performReceiveContent()`** method hands the view a piece of content from code, the same as when the user pastes it in: when [`receiveContentMimeTypes`](receivecontentmimetypes.md) isn't empty, it first dispatches the [`receivecontent`](receivecontent-event.md) event, and then the view's own handling takes the part the listener left. Use it for the app's own "Paste" button.

> **Note**: This method exists only from Android 12. On Android 11 views don't have it; check `'performReceiveContent' in View.prototype`, or `view.performReceiveContent !== undefined`, before using it.

## Syntax

```
performReceiveContent({ clip })
performReceiveContent({ clip, source, isPlainTextRequested, linkUri })
```

### Parameters

**`options.clip`**

Required. The content to hand to the view, a [`ClipData`](../clip-data.md).

**`options.source`**

Optional. Where the content came from: the [`source`](../receive-content-event/source.md) of the event dispatched. Converted to a string with `String()`; it must be one of the six names: `'app'`, `'clipboard'`, `'inputMethod'`, `'dragAndDrop'`, `'autofill'`, `'processText'`. Defaults to `'app'`.

**`options.isPlainTextRequested`**

Optional. Whether to handle it as plain text: the [`isPlainTextRequested`](../receive-content-event/isplaintextrequested.md) of the event dispatched. Converted by truthiness (`Boolean()`). Defaults to `false`.

**`options.linkUri`**

Optional. The web address that comes with the content: the [`linkUri`](../receive-content-event/linkuri.md) of the event dispatched. Converted to a string with `String()`; `null` and `undefined` give `null`. Defaults to `null`.

### Return value

A [`ClipData`](../clip-data.md), or `null`: the part of the content neither the listeners nor the view took.

- `null`: all of the content was taken. For example, a text field inserted all the text, or a listener wrote `null` to [`remaining`](../receive-content-event/remaining.md).
- A `ClipData`: the part that is left. It is a new object, not the one passed in. A plain [`View`](../view.md) takes nothing itself; when no listener handles the content, what is returned is the same content that was passed in.

### Exceptions

**`TypeError`**

- No argument passed: `Failed to execute 'performReceiveContent' on 'View': 1 argument required, but only 0 present.`
- The argument isn't an object, for example a number was passed: `Failed to execute 'performReceiveContent' on 'View': parameter 1 is not of type 'object'.`
- `clip` isn't given, or the argument is `null` or `undefined`: `Failed to execute 'performReceiveContent' on 'View': required member clip is undefined.`
- `clip` isn't a `ClipData`, for example a plain object was passed: `Failed to execute 'performReceiveContent' on 'View': clip is not of type 'ClipData'.`
- `source` isn't one of the six names: for example `Failed to execute 'performReceiveContent' on 'View': source has no value "keyboard"; expected one of: app / clipboard / inputMethod / dragAndDrop / autofill / processText`.

**`DOMException`**

Called while the view is free, throws `InvalidStateError`: `Failed to execute 'performReceiveContent': the view is not attached to an activity`. When an argument is wrong, the `TypeError` above is thrown first.

## Description

- Everything is done on the spot at the call: `receivecontent` is dispatched inside the call, and it returns only after the listeners have run and the view has handled the content. When it returns, the text field's content is already the new one.
- When `receiveContentMimeTypes` is empty, no event is dispatched, and the content goes straight to the view's own handling.
- In its own handling, [`EditText`](../edit-text.md) inserts the text; a plain `View` takes nothing, and all of it is left.

## Examples

### Make a "Paste" button

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const field = new EditText();
  const paste = new TextView();
  paste.text = 'Paste';
  paste.isClickable = true;
  paste.addEventListener('click', () => {
    const clip = application.clipboardManager.primaryClip;
    if (clip === null || field.performReceiveContent === undefined) return;
    field.performReceiveContent({ clip });
  });
  root.addView(field);
  root.addView(paste);
  e.activity.contentView = root;
});
```

**Effect**: When the user taps "Paste", the text on the clipboard is inserted in the text field.

### A plain view takes no content

```js
application.addEventListener('activitycreate', (e) => {
  const box = new View();
  e.activity.contentView = box;
  if (box.performReceiveContent === undefined) return;
  const left = box.performReceiveContent({ clip: new ClipData({ items: [{ text: 'hello' }] }) });
  console.log(left === null ? 'null' : left.items[0].text);
});
```

**Result**: From Android 12, the console prints `hello`: a plain view takes no content, and all of it is left.

### A free view

```js
const field = new EditText();
try {
  if (field.performReceiveContent !== undefined) {
    field.performReceiveContent({ clip: new ClipData({ items: [{ text: 'hi' }] }) });
  }
} catch (err) {
  if (err instanceof DOMException) console.log(err.name);
}
```

**Result**: From Android 12, the console prints `InvalidStateError`.

## Corresponding Android API

`View.performReceiveContent(ContentInfo)`. Java first builds a `ContentInfo` with `new ContentInfo.Builder(clip, source)`; `setFlags(ContentInfo.FLAG_CONVERT_TO_PLAIN_TEXT)` corresponds to `isPlainTextRequested: true`, and `setLinkUri(uri)` to `linkUri`; here they are written as options. Java returns the remaining `ContentInfo` or `null`; here it returns a `ClipData` or `null`.

## See also

- [`receivecontent`](receivecontent-event.md): the event it dispatches first
- [`receiveContentMimeTypes`](receivecontentmimetypes.md): the event is dispatched only when it isn't empty
- [`ClipboardManager`](../clipboard-manager.md): read the content on the clipboard
