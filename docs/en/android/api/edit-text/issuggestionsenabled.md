---
type: reference
native: "android.widget.TextView#setInputType"
---

# `EditText`: `isSuggestionsEnabled` property

The **`isSuggestionsEnabled`** property indicates whether the keyboard shows suggested words based on what has been typed.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`.
- `true`: the keyboard may show suggestions above the keys, and tapping one fills it into the text field.
- `false`: the keyboard is asked not to show suggestions. This suits content that is not natural language, such as verification codes and account names.
- It has an effect only with text kinds of [`inputType`](inputtype.md).
- This is a setting for the input method: whether to show them is up to the input method.

### Invalid values

No error is thrown. The value is converted as a boolean: `0` becomes `false`, and `'false'` becomes `true`, because a non-empty string is truthy.

## Examples

```js
const account = new EditText();
account.hint = 'Account';
account.isMultiline = false;
account.isSuggestionsEnabled = false;
```

**Effect**: When the user types in the account field, no suggestions appear above the keyboard.

## Corresponding Android API

The `InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS` flag in `TextView.setInputType(int)`, with the opposite meaning: the flag is added when the value is `false`.

## See also

- [`isAutoCorrectEnabled`](isautocorrectenabled.md): automatic spelling correction
- [`inputType`](inputtype.md): the kind of input
