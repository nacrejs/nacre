---
type: reference
native: "android.view.View#setTextDirection"
---

# `View`: `textDirection` property

The **`textDirection`** property says which direction a run of text in the view goes in: left to right, or right to left. The direction decides which side a line starts from, and the order of words and punctuation when Chinese or English is mixed with text written right to left, such as Arabic. It applies to text in a [`TextView`](../text-view.md) and its subclasses (such as [`EditText`](../edit-text.md)); written on a container, views inside it that have `'inherit'` follow it.

## Value

One of the strings below:

| Value | Effect |
| --- | --- |
| `'inherit'` | The same as the parent view. When it is `'inherit'` all the way up, the text goes as with `'firstStrong'` |
| `'firstStrong'` | The first character that has a direction decides: a letter written right to left, such as Arabic or Hebrew, makes the whole run right to left; one such as Chinese or English makes it left to right. When there is no character with a direction (only digits and punctuation, for example), it follows the view's [`layoutDirection`](layoutdirection.md) |
| `'anyRtl'` | Right to left as soon as there is one letter written right to left; otherwise left to right if there are characters written left to right; when there are neither, it follows the view's `layoutDirection` |
| `'ltr'` | Left to right |
| `'rtl'` | Right to left |
| `'locale'` | The direction of the system language |
| `'firstStrongLtr'` | The same as `'firstStrong'`, except that it is left to right when no character has a direction |
| `'firstStrongRtl'` | The same as `'firstStrong'`, except that it is right to left when no character has a direction |

- Readable: yes. What you read back is the name you wrote; `'inherit'` also reads back as is.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put in an activity.
- Default: `'inherit'`, for both `View` and `TextView`.
- Only JS changes it, so there is no change event.
- When [`textAlignment`](textalignment.md) is `'textStart'` or `'textEnd'`, the starting side is worked out from the direction here.

### Invalid values

It doesn't throw. The console prints a warning listing all the available names, and the value doesn't change:

```
[Nacre] textDirection has no value "auto"; expected one of: inherit / firstStrong / anyRtl / ltr / rtl / locale / firstStrongLtr / firstStrongRtl, ignored
```

## Examples

```js
const phone = new EditText();
phone.textDirection = 'ltr';
console.log(phone.textDirection);
```

**Result**: The console prints `ltr`. When the system language is Arabic, the phone number being typed still goes left to right.

```js
const quote = new TextView();
quote.text = 'Hello!';
quote.textDirection = 'rtl';
```

**Effect**: After it is put in an activity, the run goes right to left, and the exclamation mark is shown to the left of `Hello`.

## Corresponding Android API

`View.setTextDirection(int)`. `View.TEXT_DIRECTION_FIRST_STRONG` is written `'firstStrong'`, and the others likewise. Java's `getTextDirection()` reads the computed direction and never gives `'inherit'`; here, the value you wrote is read back.

## See also

- [`layoutDirection`](layoutdirection.md): which direction the view lays out in
- [`textAlignment`](textalignment.md): which side of a line the text sits on
- [`TextView`](../text-view.md)
