---
type: reference
native: "android.graphics.drawable.GradientDrawable#setThickness"
---

# `GradientDrawable`: `thickness` property

The **`thickness`** property is the thickness of a ring, in [dp](../units.md): the distance from the inner circle to the outer circle. It only has an effect on a ring ([`shape`](shape.md) is `'ring'`).

## Value

A number, in dp, 0 or greater, which can be fractional; or `null`.

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `null`: the thickness is computed from [`thicknessRatio`](thicknessratio.md), as a fraction of the `Drawable`'s width.
- When handed to the system it is rounded to a whole number of pixels, at least 1 pixel unless it is 0.

### Invalid values

- Not a finite number: throws `TypeError`, for example `thickness: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `thickness: expected a number not less than 0, got -1`.
- After a throw the value doesn't change. `undefined` gives `null`.

## Examples

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.innerRadius = 30;
ring.thickness = 6;
ring.colors = ['#ff2d55', '#ff9500'];
ring.gradientType = 'sweepGradient';
console.log(ring.thickness);
```

**Result**: The console prints `6`. A ring 6 dp thick, with the color going around the center from red to orange.

## Corresponding Android API

`GradientDrawable.setThickness(int)` and `getThickness()`. Java takes pixels and uses −1 to mean "compute from the ratio"; here it is dp, and `null` is used.

## See also

- [`thicknessRatio`](thicknessratio.md): compute the thickness from a fraction of the width
- [`innerRadius`](innerradius.md): the radius of the inner circle
