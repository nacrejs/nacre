---
type: reference
native: "android.text.InputFilter#filter"
---

# `BeforeInputEvent`: `data` property

The **`data`** property is the text this change will put in place of the replaced part.

## Value

A string.

- Read-only. Assigning to it throws `TypeError`.
- When one character is typed, it is that character.
- For a deletion it is the empty string `''`.
- When the input method puts several characters in at once, it is those characters. On a Pixel 6 (Android 17) typing pinyin with Gboard, after the user picks characters they are put into the text field all at once, and `data` is the characters picked.
- For a paste it is the whole pasted content.
- When the text field has [`maxLength`](../edit-text/maxlength.md) set, `data` is the whole text before it is truncated.
- When created with [`new`](constructor.md) and not given, it is the empty string.

## Examples

```js
const name = new EditText();
name.addEventListener('beforeinput', (e) => {
  if (e.data.includes(' ')) {
    e.preventDefault();
  }
});
```

**Effect**: Once the field is in an activity, typing a space does nothing, and other characters go in as usual.

## Corresponding Android API

The part of the `source` parameter of `InputFilter.filter()` from `start` to `end`.

## See also

- [`start`](start.md), [`end`](end.md)
- [`BeforeInputEvent`](../before-input-event.md)
