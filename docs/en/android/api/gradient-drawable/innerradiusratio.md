---
type: reference
native: "android.graphics.drawable.GradientDrawable#setInnerRadiusRatio"
---

# `GradientDrawable`: `innerRadiusRatio` property

The **`innerRadiusRatio`** property computes the radius of the inner circle of a ring from the `Drawable`'s width: the inner radius is the width divided by this number. It is used only when [`innerRadius`](innerradius.md) is `null`, and only has an effect on a ring ([`shape`](shape.md) is `'ring'`).

## Value

A number, greater than 0, which can be fractional.

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `3`: the radius of the inner circle is a third of the width.

### Invalid values

- Not a finite number: throws `TypeError`, for example `innerRadiusRatio: expected a finite number, got "x"`.
- 0 or a negative number: throws `RangeError`, for example `innerRadiusRatio: expected a number greater than 0, got 0`.
- After a throw the value doesn't change.

## Examples

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.innerRadiusRatio = 4;
ring.thicknessRatio = 12;
ring.color = '#34c759';
console.log(ring.innerRadius, ring.innerRadiusRatio);
```

**Result**: The console prints `null 4`. Used as the background of a view 96 dp wide, the inner radius is 24 dp and the ring is 8 dp thick.

## Corresponding Android API

`GradientDrawable.setInnerRadiusRatio(float)` and `getInnerRadiusRatio()`.

## See also

- [`innerRadius`](innerradius.md): give the inner radius directly
- [`thicknessRatio`](thicknessratio.md)
