---
type: reference
native: "android.view.ContentInfo#getLinkUri"
---

# `ReceiveContentEvent`: `linkUri` property

The read-only **`linkUri`** property is a web address that came with the content: where the content is from on the web. For example, when a GIF found with the keyboard's search is sent, the keyboard can attach the address of the web page the GIF is on.

## Value

A string or `null`.

- Read-only. Assigning to it throws `TypeError`.
- When an address came with the content, it is that address, usually `https://…`. Whether content sent by the keyboard carries an address, and which one, is up to the keyboard.
- When no address came with it, it is `null`.
- The content itself isn't at this address: to read the content, read the `uri` of the items in [`clip`](clip.md). `linkUri` is only for showing or recording where the content is from.
- Dispatched by [`performReceiveContent()`](../view.md#instance-methods): the `linkUri` that was passed in, or `null` when none was passed.
- Created with [`new`](constructor.md) without giving it: `null`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  if (Build.VERSION.SDK_INT >= 31) {
    field.receiveContentMimeTypes = ['image/*'];
    field.addEventListener('receivecontent', (ev) => {
      if (ev.linkUri !== null) console.log('Source: ' + ev.linkUri);
    });
  }
  e.activity.setContentView(field);
});
```

**Effect**: After the text field is put in an activity, when the keyboard sends a GIF with a web address attached, the console prints `Source: ` followed by that address.

## Corresponding Android API

`ContentInfo.getLinkUri()`. Java gives a `Uri` object; here it is a string.

## See also

- [`ReceiveContentEvent`](../receive-content-event.md)
- [`clip`](clip.md): the content itself
