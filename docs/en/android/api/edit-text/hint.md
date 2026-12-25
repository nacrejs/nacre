---
type: reference
native: "android.widget.TextView#setHint"
---

# `EditText`: `hint` property

The **`hint`** property is the hint text shown when the text field has no content, such as "Enter your phone number".

## Value

A string, or `null`.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `null`, no hint shown.
- The hint is not shown while the text field has content, and shows again after the content is deleted.
- The hint is not content: while the hint is showing, [`text`](text.md) reads `''`.
- The color of the hint is [`hintTextColor`](hinttextcolor.md).

### Invalid values

No error is thrown. A value that is not a string is converted with `String()`: `field.hint = 5` reads back `'5'`. `undefined` becomes `null`.

## Examples

```js
const field = new EditText();
field.hint = 'Enter your phone number';
console.log(field.hint, field.text === '');
```

**Result**: The console prints `Enter your phone number true`. Once the field is in an activity, the empty text field shows "Enter your phone number", and the hint disappears when the user types.

## Corresponding Android API

`TextView.setHint(CharSequence)` and `getHint()`.

## See also

- [`hintTextColor`](hinttextcolor.md): the color of the hint
- [Build a text field](../../guides/text-input.md#show-hint-text)
