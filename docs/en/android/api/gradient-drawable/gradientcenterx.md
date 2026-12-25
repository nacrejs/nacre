---
type: reference
native: "android.graphics.drawable.GradientDrawable#setGradientCenter"
---

# `GradientDrawable`: `gradientCenterX` property

The **`gradientCenterX`** property is the x coordinate of the gradient center, as a fraction of the `Drawable`'s width: 0 is the left edge, 0.5 is the middle, 1 is the right edge. A radial gradient changes outward from this center, and a sweep gradient rotates around it.

## Value

A number, a fraction, which can be fractional and can also be outside 0 to 1 (the center is outside the shape).

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `0.5`.
- The y coordinate is [`gradientCenterY`](gradientcentery.md).

### Invalid values

Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `gradientCenterX: expected a finite number, got "x"`, and the value doesn't change. A number in a string is converted as usual.

## Examples

```js
const spot = new GradientDrawable();
spot.colors = ['#ffffff', '#cccccc'];
spot.gradientType = 'radialGradient';
spot.gradientRadius = 100;
spot.gradientCenterX = 0.25;
spot.gradientCenterY = 0.25;
console.log(spot.gradientCenterX, spot.gradientCenterY);
```

**Result**: The console prints `0.25 0.25`. The center of the radial gradient is at the top-left quarter.

## Corresponding Android API

`GradientDrawable.setGradientCenter(float x, float y)` and `getGradientCenterX()`. Java sets both at once; here it is split into the two properties `gradientCenterX` and `gradientCenterY`.

## See also

- [`gradientCenterY`](gradientcentery.md)
- [`gradientType`](gradienttype.md)
