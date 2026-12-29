---
type: reference
native: android.text.InputType
---

# `InputType`

**`InputType`** provides bitmask constants for configuring [`TextView.inputType`](text-view.md) and [`EditText`](edit-text.md) keyboard layout and input behavior. Combine a class with variations and flags using bitwise OR (`|`).

**Inheritance**: none.

## Constructor

Cannot be constructed with `new`. `new InputType()` throws `TypeError`.

## Static properties

Input classes:

| Constant | Description |
| --- | --- |
| `InputType.TYPE_CLASS_TEXT` | Plain text input |
| `InputType.TYPE_CLASS_NUMBER` | Numeric input |
| `InputType.TYPE_CLASS_PHONE` | Phone number input |
| `InputType.TYPE_CLASS_DATETIME` | Date and time input |

Text variations and flags:

| Constant | Description |
| --- | --- |
| `InputType.TYPE_TEXT_VARIATION_NORMAL` | Default text variation |
| `InputType.TYPE_TEXT_VARIATION_PASSWORD` | Masked password |
| `InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD` | Visible password |
| `InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS` | Email address |
| `InputType.TYPE_TEXT_VARIATION_URI` | URI / URL |
| `InputType.TYPE_TEXT_FLAG_MULTI_LINE` | Multi-line text |
| `InputType.TYPE_TEXT_FLAG_IME_MULTI_LINE` | Requests multi-line IME support |
| `InputType.TYPE_TEXT_FLAG_CAP_WORDS` | Capitalize each word |
| `InputType.TYPE_TEXT_FLAG_CAP_SENTENCES` | Capitalize each sentence |
| `InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS` | Capitalize all characters |
| `InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS` | Disables IME suggestions |

Number variations and flags:

| Constant | Description |
| --- | --- |
| `InputType.TYPE_NUMBER_VARIATION_NORMAL` | Default number variation |
| `InputType.TYPE_NUMBER_VARIATION_PASSWORD` | Numeric password |
| `InputType.TYPE_NUMBER_FLAG_DECIMAL` | Allows decimal point |
| `InputType.TYPE_NUMBER_FLAG_SIGNED` | Allows sign (`+` / `-`) |

## Examples

```js
const edit = new EditText(activity);
edit.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS;
```

## Corresponding Android API

`android.text.InputType`.

## See also

- [`EditText`](edit-text.md)
- [`TextView`](text-view.md)
- [`EditorInfo`](editor-info.md)
- [Creating a text input](../guides/text-input.md)
