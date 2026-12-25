---
type: reference
native: "android.widget.TextView#setTextSelectHandle"
---

# `TextView`: `textSelectHandle` property

The **`textSelectHandle`** property is the selection handle under the cursor, a [`Drawable`](../drawable.md). When the user taps the text in a text field, a small handle appears under the cursor, and dragging it with a finger moves the cursor.

## Value

A `Drawable`, or `null` (the handle that comes with the system theme).

- Readable: yes. What you read back is the same object you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`, the handle that comes with the system theme. Writing `null` back restores the system theme's handle.
- It appears only in an [`EditText`](../edit-text.md), where text can be entered. The handles at the two ends of a selection are [`textSelectHandleLeft`](textselecthandleleft.md) and [`textSelectHandleRight`](textselecthandleright.md).
- The handle's size is the width and height this `Drawable` wants for itself, such as the [`intrinsicWidth`](../gradient-drawable/intrinsicwidth.md) and [`intrinsicHeight`](../gradient-drawable/intrinsicheight.md) of a `GradientDrawable`.
- If you change this `Drawable`'s properties after writing it, the change is visible only after the handle disappears and is drawn again.

### Invalid values

Neither a `Drawable` nor `null`: throws `TypeError` and the value doesn't change. For example, a color string: `textSelectHandle: expected a Drawable, got "#ff0000"`. `undefined` is the same as `null`.

## Examples

```js
const knob = new GradientDrawable();
knob.shape = 'oval';
knob.color = '#007aff';
knob.intrinsicWidth = 20;
knob.intrinsicHeight = 20;

const field = new EditText();
field.textSelectHandle = knob;
console.log(field.textSelectHandle === knob);
```

**Result**: The console prints `true`. After being put in an activity, when the user taps the text in the field, a blue dot 20 dp across appears under the cursor.

## Corresponding Android API

`TextView.setTextSelectHandle(Drawable)` and `getTextSelectHandle()`. Java doesn't accept `null`; here `null` restores the system theme's handle.

## See also

- [`textSelectHandleLeft`](textselecthandleleft.md), [`textSelectHandleRight`](textselecthandleright.md): the handles at the two ends of a selection
- [`textCursorDrawable`](textcursordrawable.md): the cursor
- [`GradientDrawable`](../gradient-drawable.md)
