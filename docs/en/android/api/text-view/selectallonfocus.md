---
type: reference
native: "android.widget.TextView#setSelectAllOnFocus"
---

# `TextView`: `selectAllOnFocus` property

The **`selectAllOnFocus`** property determines whether all the text in the view is selected when the view takes focus.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- `true`: all the text is selected when the view takes focus. On an [`EditText`](../edit-text.md), after calling [`focus()`](../view/focus.md), [`selection`](../edit-text/selection.md) runs from 0 to the length of the text.
- `false`: taking focus doesn't change the selection.
- Use it for a text field where typing should replace the old content entirely, such as a search box or an amount: once everything is selected, what the user types replaces the selection.
- It is meant for an `EditText`, where text can be entered. On a `TextView` that can't be edited, it only makes sense when the text can be selected ([`isTextSelectable`](istextselectable.md) is `true`).

### Invalid values

No error. The value is converted as a truthy or falsy value: `1` gives `true`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const search = new EditText();
  search.text = 'hello';
  search.selectAllOnFocus = true;
  e.activity.contentView = search;

  setTimeout(() => {
    search.focus();
    setTimeout(() => {
      const sel = search.selection;
      console.log(sel.start, sel.end);
    }, 300);
  }, 400);
});
```

**Result**: The console prints `0 5`: all of `hello` is selected. The keyboard slides up.

## Corresponding Android API

`TextView.setSelectAllOnFocus(boolean)`. Java has no matching getter; here, what you read back is the value you wrote.

## See also

- [`selection`](../edit-text/selection.md): the selected range
- [`focus()`](../view/focus.md): taking focus from code
- [Build a text field](../../guides/text-input.md#the-cursor-and-selected-text)
