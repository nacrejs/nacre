---
type: reference
native: "android.graphics.drawable.GradientDrawable#setInnerRadius"
---

# `GradientDrawable`: `innerRadius` property

The **`innerRadius`** property is the radius of the inner circle of a ring, in [dp](../units.md): how large the circle left empty in the middle of the ring is. It only has an effect on a ring ([`shape`](shape.md) is `'ring'`).

## Value

A number, in dp, 0 or greater, which can be fractional; or `null`.

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `null`: the radius of the inner circle is computed from [`innerRadiusRatio`](innerradiusratio.md), as a fraction of the `Drawable`'s width.
- When handed to the system it is rounded to a whole number of pixels, at least 1 pixel unless it is 0.

### Invalid values

- Not a finite number: throws `TypeError`, for example `innerRadius: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `innerRadius: expected a number not less than 0, got -1`.
- After a throw the value doesn't change. `undefined` gives `null`.

## Examples

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.innerRadius = 20;
ring.thickness = 4;
ring.color = '#3366cc';
console.log(ring.innerRadius, ring.thickness);
```

**Result**: The console prints `20 4`. A blue ring with an inner radius of 20 dp and a thickness of 4 dp.

## Corresponding Android API

`GradientDrawable.setInnerRadius(int)` and `getInnerRadius()`. Java takes pixels and uses −1 to mean "compute from the ratio"; here it is dp, and `null` is used.

## See also

- [`innerRadiusRatio`](innerradiusratio.md): compute the inner circle from a fraction of the width
- [`thickness`](thickness.md): the thickness of the ring
