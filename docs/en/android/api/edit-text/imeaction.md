---
type: reference
native: "android.widget.TextView#setImeOptions"
---

# `EditText`: `imeAction` property

The **`imeAction`** property is the action key on the keyboard: which action the key at the bottom right of the keyboard stands for, such as Search, Next, or Done.

## Value

One of the following strings:

| Value | Action | What the system does when the user presses it and no listener cancels |
| --- | --- | --- |
| `'unspecified'` | Unspecified, decided by the input method. The default | — |
| `'none'` | No action | — |
| `'go'` | Go, such as opening the URL that was entered | Single-line text field: focus moves to the next view that can take focus |
| `'search'` | Search | Single-line text field: focus moves to the next view that can take focus |
| `'send'` | Send | Single-line text field: focus moves to the next view that can take focus |
| `'next'` | Next | Focus moves to the next view that can take focus |
| `'done'` | Done | The keyboard hides |
| `'previous'` | Previous | Focus moves to the previous view that can take focus |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'unspecified'`.
- When the user presses the action key, the text field fires [`imeaction`](imeaction-event.md), and the event's `action` is the value here. If a listener calls `preventDefault()`, the system does not do what the last column of the table says: focus does not move and the keyboard does not hide.
- Whether the key shows text or an icon, and what it looks like, is up to the input method.
- If you change it while the text field has focus and the keyboard is up, the key on the keyboard changes to the new one right away, and pressing it reports the new action.
- Pressing Enter on a multiline text field makes the system insert a line break by default; see [`isMultiline`](ismultiline.md). So the action key is meant to be used with single-line text fields.

### Invalid values

Writing a name that is not in the table: no exception is thrown, a warning is printed to the console, and `imeAction` keeps its previous value.

```
[Nacre] imeAction has no value "enter"; expected one of: unspecified / none / go / search / send / next / done / previous, ignored
```

## Examples

### A search field

```js
const search = new EditText();
search.hint = 'Search';
search.isMultiline = false;
search.imeAction = 'search';
search.addEventListener('imeaction', (e) => {
  e.preventDefault();
  search.blur();
  console.log('Search: ' + search.text);
});
```

**Effect**: Once the field is in an activity, the action key of the keyboard is Search. When the user presses it, the keyboard hides and the console prints `Search: ` followed by the content of the field. Without `preventDefault()`, focus would move to the next view that can take focus.

### Jump to the next field in a form

```js
const account = new EditText();
account.isMultiline = false;
account.imeAction = 'next';
const password = new EditText();
password.inputType = 'password';
password.imeAction = 'done';
```

**Effect**: After the two text fields are put into an activity in order, pressing Next in `account` moves focus to `password`, and pressing Done in `password` hides the keyboard.

## Corresponding Android API

The action in `TextView.setImeOptions(int)` and `getImeOptions()`: `EditorInfo.IME_ACTION_SEARCH` is written as `'search'`, and so on, with the `IME_ACTION_` prefix removed and the rest in lower camel case. When the user presses the action key, Java calls `TextView.OnEditorActionListener`; here the `imeaction` event fires.

## See also

- [`imeaction`](imeaction-event.md): the action key was pressed
- [Build a text field](../../guides/text-input.md#the-action-key-on-the-keyboard)
