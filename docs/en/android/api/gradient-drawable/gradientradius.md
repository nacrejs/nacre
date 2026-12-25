---
type: reference
native: "android.graphics.drawable.GradientDrawable#setGradientRadius"
---

# `GradientDrawable`: `gradientRadius` property

The **`gradientRadius`** property is the radius of a radial gradient, in [dp](../units.md): the color reaches the last color when it gets this far from the center.

## Value

A number, in dp, 0 or greater, which can be fractional; or `null`.

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `null`, not set. When it isn't set, the radius handed to the system is 0.5 pixels, so you need to write it when using a radial gradient.
- It only has an effect on a radial gradient ([`gradientType`](gradienttype.md) is `'radialGradient'`).

### Invalid values

- Not a finite number: throws `TypeError`, for example `gradientRadius: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `gradientRadius: expected a number not less than 0, got -1`.
- After a throw the value doesn't change. `undefined` gives `null`.

## Examples

```js
const glow = new GradientDrawable();
glow.shape = 'oval';
glow.colors = ['#ffffff', '#ffffff00'];
glow.gradientType = 'radialGradient';
glow.gradientRadius = 50;
console.log(glow.gradientRadius);
```

**Result**: The console prints `50`. Used as the background of a view 100 dp square, it is white in the middle and gradually becomes transparent over 50 dp outward.

## Corresponding Android API

`GradientDrawable.setGradientRadius(float)` and `getGradientRadius()`. Java takes pixels; here it is dp. When it isn't set, Java reads 0; here it reads `null`.

## See also

- [`gradientType`](gradienttype.md)
- [`gradientCenterX`](gradientcenterx.md), [`gradientCenterY`](gradientcentery.md): where the center is
