---
type: reference
native: "android.widget.TextView#setTextSelectHandleLeft"
---

# `TextView`: `textSelectHandleLeft` property

The **`textSelectHandleLeft`** property is the selection handle at the start of a selection, a [`Drawable`](../drawable.md). When a piece of text is selected, each end of the range has a small handle, and dragging them with a finger adjusts the selection. In text written left to right, the start is on the left.

## Value

A `Drawable`, or `null` (the handle that comes with the system theme).

- Readable: yes. What you read back is the same object you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`, the handle that comes with the system theme. Writing `null` back restores the system theme's handle.
- The handle at the end is [`textSelectHandleRight`](textselecthandleright.md). The two are usually written as a pair.
- It appears in an [`EditText`](../edit-text.md), and in a `TextView` whose [`isTextSelectable`](istextselectable.md) is `true`.
- The handle's size is the width and height this `Drawable` wants for itself, such as the [`intrinsicWidth`](../gradient-drawable/intrinsicwidth.md) and [`intrinsicHeight`](../gradient-drawable/intrinsicheight.md) of a `GradientDrawable`.

### Invalid values

Neither a `Drawable` nor `null`: throws `TypeError` and the value doesn't change. For example, a color string: `textSelectHandleLeft: expected a Drawable, got "#ff0000"`. `undefined` is the same as `null`.

## Examples

```js
const knob = new GradientDrawable();
knob.shape = 'oval';
knob.color = '#007aff';
knob.intrinsicWidth = 20;
knob.intrinsicHeight = 20;

const orderNo = new TextView();
orderNo.text = 'Order no. 2026120500123';
orderNo.isTextSelectable = true;
orderNo.textSelectHandleLeft = knob;
orderNo.textSelectHandleRight = knob;
console.log(orderNo.textSelectHandleLeft === knob);
```

**Result**: The console prints `true`. After being put in an activity, when the user long-presses to select some text, each end of the selection is a blue dot 20 dp across.

## Corresponding Android API

`TextView.setTextSelectHandleLeft(Drawable)` and `getTextSelectHandleLeft()`. Java doesn't accept `null`; here `null` restores the system theme's handle.

## See also

- [`textSelectHandleRight`](textselecthandleright.md): the handle at the end
- [`textSelectHandle`](textselecthandle.md): the handle under the cursor
- [`isTextSelectable`](istextselectable.md): whether the user can long-press to select text
