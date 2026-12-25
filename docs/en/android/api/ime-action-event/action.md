---
type: reference
native: "android.widget.TextView.OnEditorActionListener#onEditorAction"
---

# `ImeActionEvent`: `action` property

The **`action`** property is the action the system reported: which action key the user pressed.

## Value

A string, one of the values of [`imeAction`](../edit-text/imeaction.md): `'unspecified'`, `'none'`, `'go'`, `'search'`, `'send'`, `'next'`, `'done'`, `'previous'`. See `imeAction` for what each action means.

- Read-only. Assigning to it throws `TypeError`.
- When the action key on the on-screen keyboard is pressed, it is the action of that key, which is the `imeAction` of the text field. If `imeAction` is changed while the field has focus, the new value is reported.
- When the Enter key of a hardware keyboard is pressed: on a multiline text field it is `'unspecified'`; on a single-line text field it is the `imeAction` of the text field.
- When created with [`new`](constructor.md) and not given, it is `'unspecified'`.

## Examples

```js
const query = new EditText();
query.isMultiline = false;
query.imeAction = 'search';
query.addEventListener('imeaction', (e) => {
  if (e.action === 'search') {
    e.preventDefault();
    query.blur();
  }
});
```

**Effect**: Once the field is in an activity, when the user presses the Search key on the keyboard, the keyboard hides and the text field loses focus.

## Corresponding Android API

The `actionId` parameter of `OnEditorActionListener.onEditorAction()`: `EditorInfo.IME_ACTION_SEARCH` is `'search'`, and so on. For the hardware Enter key on a multiline text field, Java gives `EditorInfo.IME_NULL`; here it is `'unspecified'`.

## See also

- [`imeAction`](../edit-text/imeaction.md): the action key of a text field
- [`ImeActionEvent`](../ime-action-event.md)
