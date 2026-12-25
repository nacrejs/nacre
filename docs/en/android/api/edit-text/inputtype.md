---
type: reference
native: "android.widget.TextView#setInputType"
---

# `EditText`: `inputType` property

The **`inputType`** property is the kind of input: whether the text field is for plain text, a number, a phone number, or a password. The keyboard (input method) provides suitable keys accordingly, and the content is displayed accordingly.

## Value

One of the following strings.

Text kinds:

| Value | What is to be entered |
| --- | --- |
| `'text'` | Plain text. The default |
| `'uri'` | A URL |
| `'email'` | An email address |
| `'emailSubject'` | The subject of an email |
| `'shortMessage'` | A short message |
| `'longMessage'` | A long message, such as the body of an email |
| `'personName'` | A person's name |
| `'postalAddress'` | A postal address |
| `'password'` | A password; the content is displayed as dots |
| `'visiblePassword'` | A password; the content is displayed as usual |
| `'webEditText'` | Text in a web form |
| `'filter'` | Text used to filter a list |
| `'phonetic'` | A pronunciation (phonetic spelling) |
| `'webEmail'` | An email address in a web form |
| `'webPassword'` | A password in a web form; the content is displayed as dots |

Number kinds:

| Value | What is to be entered |
| --- | --- |
| `'number'` | An integer without a sign |
| `'signedNumber'` | An integer that may have a sign |
| `'decimal'` | A number that may have a decimal point |
| `'signedDecimal'` | A number that may have a sign and a decimal point |
| `'numberPassword'` | A numeric password; the content is displayed as dots |

Others:

| Value | What is to be entered |
| --- | --- |
| `'phone'` | A phone number |
| `'datetime'` | A date and time |
| `'date'` | A date |
| `'time'` | A time |
| `'none'` | Not typed on the keyboard |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'text'`.
- The keyboard shows keys according to this kind. What the keyboard looks like for each kind, and whether a password is shown as dots, depends on the input method the user has installed.
- Number kinds accept only digits: when `inputType` is `'number'` and the user types `a1b2`, only `12` goes into the text field.
- It governs only the user's input. `text` written from code goes in as it is: with `'number'`, writing `'a1b2'` makes the content `'a1b2'`.
- [`isMultiline`](ismultiline.md), [`autoCapitalize`](autocapitalize.md), [`isAutoCorrectEnabled`](isautocorrectenabled.md), and [`isSuggestionsEnabled`](issuggestionsenabled.md) have an effect only with text kinds. The three password kinds (`'password'`, `'visiblePassword'`, `'webPassword'`) are single-line whatever `isMultiline` is. Number kinds and the other kinds are all single-line.

### Invalid values

Writing a name that is not in the table: no exception is thrown, a warning that lists all available names is printed to the console, and `inputType` keeps its previous value.

```
[Nacre] inputType has no value "numeric"; expected one of: text / uri / email / emailSubject / shortMessage / longMessage / personName / postalAddress / password / visiblePassword / webEditText / filter / phonetic / webEmail / webPassword / number / signedNumber / decimal / signedDecimal / numberPassword / phone / datetime / date / time / none, ignored
```

## Examples

### Digits only

```js
const quantity = new EditText();
quantity.inputType = 'number';
console.log(quantity.inputType);
```

**Result**: The console prints `number`. Once the field is in an activity, letters the user types do not go into the text field; only digits do.

### A password field

```js
const password = new EditText();
password.hint = 'Password';
password.inputType = 'password';
```

**Effect**: Once the field is in an activity, each character typed is displayed as a dot, and the text field has only one line. `password.text` reads the real content.

## Corresponding Android API

`TextView.setInputType(int)` and `getInputType()`. Java's `inputType` is one integer put together from a class, a variation, and several flags; here `inputType` is only the class plus the variation, and the flags are split into the four properties `isMultiline`, `autoCapitalize`, `isAutoCorrectEnabled`, and `isSuggestionsEnabled`.

| Java | JS |
| --- | --- |
| `TYPE_CLASS_TEXT \| TYPE_TEXT_VARIATION_NORMAL` | `'text'` |
| `TYPE_CLASS_TEXT \| TYPE_TEXT_VARIATION_EMAIL_ADDRESS` | `'email'` |
| `TYPE_CLASS_TEXT \| TYPE_TEXT_VARIATION_PASSWORD` | `'password'` |
| `TYPE_CLASS_NUMBER \| TYPE_NUMBER_FLAG_DECIMAL` | `'decimal'` |
| `TYPE_CLASS_NUMBER \| TYPE_NUMBER_VARIATION_PASSWORD` | `'numberPassword'` |
| `TYPE_CLASS_PHONE` | `'phone'` |
| `TYPE_CLASS_DATETIME \| TYPE_DATETIME_VARIATION_DATE` | `'date'` |
| `TYPE_NULL` | `'none'` |
| `TYPE_TEXT_FLAG_MULTI_LINE` | `isMultiline = true` |

## See also

- [`isMultiline`](ismultiline.md): single line or multiple lines
- [`imeAction`](imeaction.md): the action key on the keyboard
- [Build a text field](../../guides/text-input.md#choose-the-keyboard-type)
- [Enums](../enums.md): the rules for writing values as strings
