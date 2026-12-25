---
type: reference
native: "android.graphics.drawable.GradientDrawable#setGradientType"
---

# `GradientDrawable`: `gradientType` property

The **`gradientType`** property is the kind of gradient: along what path the color changes.

## Value

One of the strings below:

| Value | Gradient | Determined by |
| --- | --- | --- |
| `'linearGradient'` | Linear: the color changes along a straight line | The direction is [`orientation`](orientation.md) |
| `'radialGradient'` | Radial: the color changes in rings outward from the center | The center is [`gradientCenterX`](gradientcenterx.md) and [`gradientCenterY`](gradientcentery.md), and the radius is [`gradientRadius`](gradientradius.md) |
| `'sweepGradient'` | Sweep: the color changes once around the center | The center is `gradientCenterX` and `gradientCenterY` |

- Readable: yes.
- Writable: yes. It can be written at any time; every view using it changes with it.
- Default: `'linearGradient'`.
- There is a gradient, and this property has an effect, only when [`colors`](colors.md) is not `null`.

### Invalid values

It doesn't throw. The console prints a warning listing all the available names, and the value doesn't change:

```
[Nacre] gradientType has no value "linear"; expected one of: linearGradient / radialGradient / sweepGradient, ignored
```

## Examples

```js
const glow = new GradientDrawable();
glow.shape = 'oval';
glow.colors = ['#ffffff', '#3366cc'];
glow.gradientType = 'radialGradient';
glow.gradientRadius = 60;
console.log(glow.gradientType);
```

**Result**: The console prints `radialGradient`. Used as the background of a view 120 dp square, it is white in the middle and turns blue over 60 dp outward.

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.colors = ['#ff0000', '#ffff00', '#ff0000'];
ring.gradientType = 'sweepGradient';
```

**Effect**: A ring whose color goes around the center from red to yellow and back to red.

## Corresponding Android API

`GradientDrawable.setGradientType(int)` and `getGradientType()`. `GradientDrawable.RADIAL_GRADIENT` is written `'radialGradient'`, and the others likewise.

## See also

- [`colors`](colors.md): the colors of the gradient
- [`orientation`](orientation.md), [`gradientRadius`](gradientradius.md)
