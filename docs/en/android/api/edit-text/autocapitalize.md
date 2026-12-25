---
type: reference
native: "android.widget.TextView#setInputType"
---

# `EditText`: `autoCapitalize` property

The **`autoCapitalize`** property indicates which English letters the keyboard capitalizes automatically.

## Value

One of the following strings:

| Value | Effect |
| --- | --- |
| `'none'` | No automatic capitalization. The default |
| `'characters'` | Every letter is capitalized |
| `'words'` | The first letter of each word is capitalized |
| `'sentences'` | The first letter of each sentence is capitalized |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'none'`.
- It has an effect only with text kinds of [`inputType`](inputtype.md), not with number or other kinds.
- This is a setting for the input method: whether the keyboard follows it is up to the input method. It affects only characters the user types on the keyboard, and does not change `text` written from code.

### Invalid values

Writing a name that is not in the table: no exception is thrown, a warning is printed to the console, and `autoCapitalize` keeps its previous value.

```
[Nacre] autoCapitalize has no value "all"; expected one of: none / characters / words / sentences, ignored
```

## Examples

```js
const fullName = new EditText();
fullName.hint = 'Full name';
fullName.inputType = 'personName';
fullName.autoCapitalize = 'words';
```

**Effect**: When the user types `john smith`, the keyboard produces `John Smith`.

## Corresponding Android API

Three flags in `TextView.setInputType(int)`: `InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS` is written as `'characters'`, `TYPE_TEXT_FLAG_CAP_WORDS` as `'words'`, `TYPE_TEXT_FLAG_CAP_SENTENCES` as `'sentences'`, and none of them is `'none'`.

## See also

- [`inputType`](inputtype.md): the kind of input
- [`isAutoCorrectEnabled`](isautocorrectenabled.md): automatic spelling correction
