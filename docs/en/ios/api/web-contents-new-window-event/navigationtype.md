---
type: reference
native: WebContentsNewWindowEvent.navigationType
---

# `WebContentsNewWindowEvent`: `navigationType` property

The **`navigationType`** property indicates what caused the new-window request.

## Value

String, one of the following:

- Read-only. Assigning to it throws `TypeError`.
- `'linkActivated'`: tapping a link (for example `<a target="_blank">`).
- `'formSubmitted'`: submitting a form targeting a new window.
- `'backForward'`: back/forward-triggered navigation.
- `'reload'`: reload-triggered navigation.
- `'formResubmitted'`: resubmitting a form.
- `'other'`: anything else, most commonly a script calling `window.open()`.
- When created with [`new`](constructor.md) without this option, it is `'other'`.

## Examples

```js
const contents = new WebView().webContents;
contents.addEventListener('new-window', (e) => {
  console.log(e.navigationType, e.url);
});
```

**Effect**: logs what triggered the request and the URL.

## Corresponding iOS API

`navigationAction.navigationType`.

## See also

- [`WebContentsNewWindowEvent`](../web-contents-new-window-event.md)
