---
type: reference
native: "android.widget.TextView#setInputType"
---

# `EditText`: `isMultiline` property

The **`isMultiline`** property indicates whether the text field can take multiple lines: whether pressing the Enter key inserts a line break, or is treated only as one press of the action key.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`. A new text field is multiline.
- `true`: pressing Enter inserts a line break at the cursor, and the content can have multiple lines. [`imeaction`](imeaction-event.md) fires before the line break is inserted, and if a listener calls `preventDefault()` no line break is inserted.
- `false`: pressing Enter does not insert a line break and only fires `imeaction`. The content is shown on one line.
- It has an effect only with kinds of [`inputType`](inputtype.md) that are text and not passwords: `'text'`, `'uri'`, `'email'`, `'emailSubject'`, `'shortMessage'`, `'longMessage'`, `'personName'`, `'postalAddress'`, `'webEditText'`, `'filter'`, `'phonetic'`, `'webEmail'`. All other kinds are single-line, and reading it back still returns the value written.
- While single-line, [`maxLines`](../text-view/maxlines.md) and [`minLines`](../text-view/minlines.md), inherited from `TextView`, have no effect, and reading them back still returns the values written. After switching back to multiline, they take effect again.
- "Pressing Enter" above refers to the Enter key of a hardware keyboard.

### Invalid values

No error is thrown. The value is converted as a boolean: `field.isMultiline = 'yes'` reads back `true`.

## Examples

### A one-line text field

```js
const name = new EditText();
name.hint = 'Nickname';
name.isMultiline = false;
name.imeAction = 'done';
```

**Effect**: Once the field is in an activity, pressing Enter does not insert a line break, and pressing the Done key on the keyboard fires `imeaction`.

### Writing a paragraph

```js
const note = new EditText();
note.hint = 'Notes';
note.minLines = 3;
note.maxLines = 6;
```

**Effect**: `isMultiline` is the default `true`, and pressing Enter inserts a line break. The text field is at least 3 lines tall and shows at most 6 lines.

## Corresponding Android API

The `InputType.TYPE_TEXT_FLAG_MULTI_LINE` flag in `TextView.setInputType(int)`: it is added when the value is `true` and removed when `false`. The three password kinds do not get this flag.

## See also

- [`inputType`](inputtype.md): the kind of input
- [`imeaction`](imeaction-event.md): the action key or Enter was pressed
- [Build a text field](../../guides/text-input.md#single-line-only)
