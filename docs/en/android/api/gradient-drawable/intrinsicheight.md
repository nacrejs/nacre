---
type: reference
native: "android.graphics.drawable.GradientDrawable#setSize"
---

# `GradientDrawable`: `intrinsicHeight` property

The **`intrinsicHeight`** property is the height this `Drawable` wants for itself, in [dp](../units.md). When it is used in an [`ImageView`](../image-view.md), or in a view that has no content and whose size is decided by its background, it determines the size.

## Value

A number, in dp, 0 or greater, which can be fractional; or `null`.

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `null`: no wanted height, and the size is decided entirely by the view that uses it.
- When handed to the system it is rounded to a whole number of pixels, at least 1 pixel unless it is 0.
- The width is [`intrinsicWidth`](intrinsicwidth.md).

### Invalid values

- Not a finite number: throws `TypeError`, for example `intrinsicHeight: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `intrinsicHeight: expected a number not less than 0, got -1`.
- After a throw the value doesn't change. `undefined` gives `null`.

## Examples

```js
const bar = new GradientDrawable();
bar.color = '#e5e5ea';
bar.intrinsicHeight = 48.5;
console.log(bar.intrinsicHeight, bar.intrinsicWidth);
```

**Result**: The console prints `48.5 null`.

## Corresponding Android API

`GradientDrawable.setSize(int width, int height)` and `getIntrinsicHeight()`. Java sets width and height at once, takes pixels and uses −1 for none; here it is split into two properties, in dp, using `null`.

## See also

- [`intrinsicWidth`](intrinsicwidth.md)
