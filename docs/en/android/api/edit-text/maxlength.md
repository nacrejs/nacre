---
type: reference
native: "android.text.InputFilter.LengthFilter"
---

# `EditText`: `maxLength` property

The **`maxLength`** property is the maximum number of characters the user can enter in the text field.

## Value

An integer that is 0 or greater, or `null`.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `null`, no limit.
- Counted in UTF-16 code units, like the `length` of a JS string: one Chinese character counts as 1, and a character outside the Basic Multilingual Plane, such as an emoji, counts as 2.
- It limits only the user's input. When the content has already reached this length, characters the user types do not go in. When several characters are entered at once and exceed it, the excess is cut off. A character that counts as 2 is never cut in half.
- `text` written from code is not limited and is not truncated. Changing `maxLength` to less than the existing content does not change the existing content.
- `0`: the user cannot enter any characters.
- [`beforeinput`](beforeinput-event.md) fires before truncation: the event's `data` is all the text the user wants to enter, and if no listener cancels, it is then truncated according to `maxLength`.
- While the input method is composing text (for example pinyin that has not been picked yet), it does not truncate; it truncates once the text is final.

### Invalid values

- A decimal is truncated toward zero: `3.9` becomes 3. A number in a string is converted as usual: `'6'` becomes 6.
- `null` and `undefined` become `null`, no limit.
- Cannot be converted to a finite number: `TypeError` is thrown, for example `maxLength: expected a finite number, got "abc"`.
- A negative number: `RangeError` is thrown, for example `maxLength: -1 is negative; expected 0 or more`.
- After an exception, the value is unchanged.

## Examples

### A verification code of at most 6 digits

```js
const code = new EditText();
code.inputType = 'number';
code.maxLength = 6;
console.log(code.maxLength);
```

**Result**: The console prints `6`. Once the field is in an activity, the user can enter only digits, and nothing typed after the 6th digit goes in.

### Text written from code is not truncated

```js
const field = new EditText();
field.maxLength = 2;
field.text = 'abcdef';
console.log(field.text);
```

**Result**: The console prints `abcdef`.

## Corresponding Android API

In Java you install an `InputFilter.LengthFilter` with `TextView.setFilters()`. Here it is a single property that limits only the user's input; `text` written from code is not truncated.

## See also

- [`beforeinput`](beforeinput-event.md): stop changes by your own rules
- [Build a text field](../../guides/text-input.md#limit-the-length)
