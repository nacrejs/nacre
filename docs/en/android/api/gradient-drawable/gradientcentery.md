---
type: reference
native: "android.graphics.drawable.GradientDrawable#setGradientCenter"
---

# `GradientDrawable`: `gradientCenterY` property

The **`gradientCenterY`** property is the y coordinate of the gradient center, as a fraction of the `Drawable`'s height: 0 is the top edge, 0.5 is the middle, 1 is the bottom edge. A radial gradient changes outward from this center, and a sweep gradient rotates around it.

## Value

A number, a fraction, which can be fractional and can also be outside 0 to 1 (the center is outside the shape).

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `0.5`.
- The x coordinate is [`gradientCenterX`](gradientcenterx.md).

### Invalid values

Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `gradientCenterY: expected a finite number, got "x"`, and the value doesn't change. A number in a string is converted as usual.

## Examples

```js
const sun = new GradientDrawable();
sun.colors = ['#fff3b0', '#ff9f1c'];
sun.gradientType = 'radialGradient';
sun.gradientRadius = 80;
sun.gradientCenterY = 1;
console.log(sun.gradientCenterY);
```

**Result**: The console prints `1`. The center of the radial gradient is in the middle of the bottom edge, and the color spreads upward from the bottom edge.

## Corresponding Android API

`GradientDrawable.setGradientCenter(float x, float y)` and `getGradientCenterY()`. Java sets both at once; here it is split into two properties.

## See also

- [`gradientCenterX`](gradientcenterx.md)
- [`gradientType`](gradienttype.md)
