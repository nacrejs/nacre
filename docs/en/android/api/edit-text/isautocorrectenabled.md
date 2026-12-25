---
type: reference
native: "android.widget.TextView#setInputType"
---

# `EditText`: `isAutoCorrectEnabled` property

The **`isAutoCorrectEnabled`** property indicates whether the keyboard automatically corrects misspelled words.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- `true`: the keyboard may replace a word it considers misspelled with the correct spelling.
- `false`: the keyboard is not asked to correct automatically.
- It has an effect only with text kinds of [`inputType`](inputtype.md).
- This is a setting for the input method: whether to correct is up to the input method.

### Invalid values

No error is thrown. The value is converted as a boolean: `1` becomes `true` and `''` becomes `false`.

## Examples

```js
const message = new EditText();
message.inputType = 'shortMessage';
message.isAutoCorrectEnabled = true;
```

**Effect**: When the user writes a message, the keyboard changes misspelled English words to the correct spelling.

## Corresponding Android API

The `InputType.TYPE_TEXT_FLAG_AUTO_CORRECT` flag in `TextView.setInputType(int)`: it is added when the value is `true`.

## See also

- [`isSuggestionsEnabled`](issuggestionsenabled.md): show suggestions
- [`autoCapitalize`](autocapitalize.md): automatic capitalization
