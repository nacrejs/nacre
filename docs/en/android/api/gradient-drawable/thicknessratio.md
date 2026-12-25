---
type: reference
native: "android.graphics.drawable.GradientDrawable#setThicknessRatio"
---

# `GradientDrawable`: `thicknessRatio` property

The **`thicknessRatio`** property computes the thickness of a ring from the `Drawable`'s width: the thickness is the width divided by this number. It is used only when [`thickness`](thickness.md) is `null`, and only has an effect on a ring ([`shape`](shape.md) is `'ring'`).

## Value

A number, greater than 0, which can be fractional.

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `9`: the thickness is a ninth of the width.

### Invalid values

- Not a finite number: throws `TypeError`, for example `thicknessRatio: expected a finite number, got "x"`.
- 0 or a negative number: throws `RangeError`, for example `thicknessRatio: expected a number greater than 0, got -2`.
- After a throw the value doesn't change.

## Examples

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.thicknessRatio = 20;
ring.color = '#8e8e93';
console.log(ring.thickness, ring.thicknessRatio);
```

**Result**: The console prints `null 20`. Used as the background of a view 100 dp wide, the ring is 5 dp thick.

## Corresponding Android API

`GradientDrawable.setThicknessRatio(float)` and `getThicknessRatio()`.

## See also

- [`thickness`](thickness.md): give the thickness directly
- [`innerRadiusRatio`](innerradiusratio.md)
