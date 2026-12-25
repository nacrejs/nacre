---
type: reference
native: "android.graphics.drawable.GradientDrawable#setSize"
---

# `GradientDrawable`: `intrinsicWidth` property

The **`intrinsicWidth`** property is the width this `Drawable` wants for itself, in [dp](../units.md). When it is used in an [`ImageView`](../image-view.md), or in a view that has no content and whose size is decided by its background, it determines the size.

## Value

A number, in dp, 0 or greater, which can be fractional; or `null`.

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `null`: no wanted width, and the size is decided entirely by the view that uses it.
- When handed to the system it is rounded to a whole number of pixels, at least 1 pixel unless it is 0.
- The height is [`intrinsicHeight`](intrinsicheight.md).

### Invalid values

- Not a finite number: throws `TypeError`, for example `intrinsicWidth: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `intrinsicWidth: expected a number not less than 0, got -1`.
- After a throw the value doesn't change. `undefined` gives `null`.

## Examples

```js
const dot = new GradientDrawable();
dot.shape = 'oval';
dot.color = '#ff3b30';
dot.intrinsicWidth = 8;
dot.intrinsicHeight = 8;
const badge = new ImageView();
badge.drawable = dot;
console.log(dot.intrinsicWidth, dot.intrinsicHeight);
```

**Result**: The console prints `8 8`. After it is put in an activity, `badge` shows a red dot 8 dp in diameter.

## Corresponding Android API

`GradientDrawable.setSize(int width, int height)` and `getIntrinsicWidth()`. Java sets width and height at once, takes pixels and uses −1 for none; here it is split into two properties, in dp, using `null`.

## See also

- [`intrinsicHeight`](intrinsicheight.md)
