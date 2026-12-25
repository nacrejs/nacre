---
type: reference
native: "android.widget.TextView#setTextSelectHandleRight"
---

# `TextView`: `textSelectHandleRight` property

The **`textSelectHandleRight`** property is the selection handle at the end of a selection, a [`Drawable`](../drawable.md). When a piece of text is selected, each end of the range has a small handle, and dragging them with a finger adjusts the selection. In text written left to right, the end is on the right.

## Value

A `Drawable`, or `null` (the handle that comes with the system theme).

- Readable: yes. What you read back is the same object you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`, the handle that comes with the system theme. Writing `null` back restores the system theme's handle.
- The handle at the start is [`textSelectHandleLeft`](textselecthandleleft.md). The two are usually written as a pair.
- It appears in an [`EditText`](../edit-text.md), and in a `TextView` whose [`isTextSelectable`](istextselectable.md) is `true`.
- The handle's size is the width and height this `Drawable` wants for itself, such as the [`intrinsicWidth`](../gradient-drawable/intrinsicwidth.md) and [`intrinsicHeight`](../gradient-drawable/intrinsicheight.md) of a `GradientDrawable`.

### Invalid values

Neither a `Drawable` nor `null`: throws `TypeError` and the value doesn't change. For example, a color string: `textSelectHandleRight: expected a Drawable, got "#ff0000"`. `undefined` is the same as `null`.

## Examples

```js
const knob = new GradientDrawable();
knob.shape = 'rectangle';
knob.color = '#34c759';
knob.cornerRadius = 4;
knob.intrinsicWidth = 16;
knob.intrinsicHeight = 24;

const field = new EditText();
field.text = 'Select this text';
field.textSelectHandleRight = knob;
console.log(field.textSelectHandleRight === knob);
```

**Result**: The console prints `true`. After being put in an activity, when the user selects some text, the end of the selection is a green rounded rectangle 16 × 24 dp. The start still uses the system theme's handle.

## Corresponding Android API

`TextView.setTextSelectHandleRight(Drawable)` and `getTextSelectHandleRight()`. Java doesn't accept `null`; here `null` restores the system theme's handle.

## See also

- [`textSelectHandleLeft`](textselecthandleleft.md): the handle at the start
- [`textSelectHandle`](textselecthandle.md): the handle under the cursor
- [`GradientDrawable`](../gradient-drawable.md)
