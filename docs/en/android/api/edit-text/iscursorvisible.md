---
type: reference
native: "android.widget.TextView#setCursorVisible"
---

# `EditText`: `isCursorVisible` property

The **`isCursorVisible`** property indicates whether the blinking cursor is shown while the text field has focus.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`.
- `true`: the cursor is shown while the field has focus.
- `false`: the cursor is not shown. The user can still type, and [`selection`](selection.md) still keeps track of the cursor position.

### Invalid values

No error is thrown. The value is converted as a boolean: `0` becomes `false`.

## Examples

```js
const code = new EditText();
code.inputType = 'number';
code.maxLength = 4;
code.isCursorVisible = false;
console.log(code.isCursorVisible);
```

**Result**: The console prints `false`. Once the field is in an activity and has focus, no cursor is shown in the text field, and the user can still enter a 4-digit number.

## Corresponding Android API

`TextView.setCursorVisible(boolean)` and `isCursorVisible()`.

## See also

- [`selection`](selection.md): the position of the cursor
