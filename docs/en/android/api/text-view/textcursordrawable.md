---
type: reference
native: "android.widget.TextView#setTextCursorDrawable"
---

# `TextView`: `textCursorDrawable` property

The **`textCursorDrawable`** property is the blinking cursor in a text field, a [`Drawable`](../drawable.md). A `Drawable` is something that can be drawn: a color, a gradient rounded rectangle, an image.

## Value

A `Drawable`, or `null` (the cursor that comes with the system theme).

- Readable: yes. What you read back is the same object you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`, the cursor that comes with the system theme. Writing `null` back restores the system theme's cursor.
- The cursor appears only in an [`EditText`](../edit-text.md), where text can be entered. Whether it is shown is decided by [`isCursorVisible`](../edit-text/iscursorvisible.md).
- The cursor's width is the width this `Drawable` wants for itself, such as the [`intrinsicWidth`](../gradient-drawable/intrinsicwidth.md) of a `GradientDrawable`; its height follows the line.
- If you change this `Drawable`'s properties after writing it, the change is visible only after the cursor disappears and is drawn again.

### Invalid values

Neither a `Drawable` nor `null`: throws `TypeError` and the value doesn't change. For example, a color string: `textCursorDrawable: expected a Drawable, got "#ff0000"`. `undefined` is the same as `null`.

## Examples

```js
const cursor = new GradientDrawable();
cursor.color = '#ff3b30';
cursor.intrinsicWidth = 2;

const field = new EditText();
field.textCursorDrawable = cursor;
console.log(field.textCursorDrawable === cursor);
```

**Result**: The console prints `true`. After being put in an activity and taking focus, the cursor is a red vertical line 2 dp wide.

## Corresponding Android API

`TextView.setTextCursorDrawable(Drawable)` and `getTextCursorDrawable()`. Passing `null` in Java isn't the same as here; here `null` restores the system theme's cursor.

## See also

- [`textSelectHandle`](textselecthandle.md): the selection handle under the cursor
- [`isCursorVisible`](../edit-text/iscursorvisible.md): whether the cursor is shown
- [`GradientDrawable`](../gradient-drawable.md): drawing a vertical line with a width
