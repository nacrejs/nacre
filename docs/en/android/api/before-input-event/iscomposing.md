---
type: reference
native: "android.text.Spanned#SPAN_COMPOSING"
---

# `BeforeInputEvent`: `isComposing` property

The **`isComposing`** property indicates whether the input method was composing text when this change happened.

Composition is the process in which the input method first puts text that is not yet final into the text field. For example, when typing pinyin with some input methods, the pinyin letters are first put into the text field with a line drawn under them, and are replaced by Chinese characters once the user picks them.

## Value

A boolean.

- Read-only. Assigning to it throws `TypeError`.
- `true`: this change is one step of a composition. The event cannot be canceled then: `cancelable` is `false`, and calling `preventDefault()` has no effect. [`maxLength`](../edit-text/maxlength.md) does not truncate either; it truncates once the text is final.
- `false`: an ordinary change, which can be canceled.
- When created with [`new`](constructor.md) and not given, it is `false`.

Not every input method composes text inside the text field: for example, on a Pixel 6 (Android 17), Gboard keeps pinyin in the keyboard's own candidate bar, and does not compose English in the text field either, so `isComposing` stays `false`.

## Examples

```js
const field = new EditText();
field.addEventListener('beforeinput', (e) => {
  if (e.isComposing) return;
  if (/[^0-9a-z]/i.test(e.data)) {
    e.preventDefault();
  }
});
```

**Effect**: Once the field is in an activity, only letters and digits can be entered. The steps of a composition are not checked; they are checked once the text is final.

## Corresponding Android API

It is `true` when the changed text carries the `Spanned.SPAN_COMPOSING` mark.

## See also

- [`BeforeInputEvent`](../before-input-event.md)
- [`beforeinput`](../edit-text/beforeinput-event.md)
