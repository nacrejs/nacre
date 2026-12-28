---
type: reference
native: android.graphics.drawable.GradientDrawable
---

# `GradientDrawable`

**`GradientDrawable`** is a [`Drawable`](drawable.md) supporting solid or gradient fills, rounded corners, strokes, and geometric shapes (`'rectangle'`, `'oval'`, `'line'`, `'ring'`, `'arc'`). Length properties and parameters are in native pixels (px).

**Inheritance**: [`Drawable`](drawable.md) → `GradientDrawable`

See [Setting backgrounds, rounded corners, borders, and shadows](../guides/appearance.md) for usage examples.

## Constructor

```js
new GradientDrawable()
new GradientDrawable(orientation, colors)
```

- With no arguments, creates a default rectangle `GradientDrawable`.
- With `orientation` (`GradientDrawableOrientation`) and `colors` (array of 32-bit ARGB integers), creates a gradient.

## Static properties

Android native shape and gradient integer constants:

| Constant | Description |
| --- | --- |
| `GradientDrawable.RECTANGLE` | Rectangle shape constant |
| `GradientDrawable.OVAL` | Oval shape constant |
| `GradientDrawable.LINE` | Line shape constant |
| `GradientDrawable.RING` | Ring shape constant |
| `GradientDrawable.LINEAR_GRADIENT` | Linear gradient constant |
| `GradientDrawable.RADIAL_GRADIENT` | Radial gradient constant |
| `GradientDrawable.SWEEP_GRADIENT` | Sweep gradient constant |

## Instance properties

Also inherits [`Drawable`](drawable.md) properties such as `alpha`, `level`, and `colorFilter`.

| Property | Description |
| --- | --- |
| `shape` | Shape (`GradientDrawableShape`): `'rectangle'`, `'oval'`, `'line'`, `'ring'`, or `'arc'` |
| `cornerRadius` | Uniform corner radius in px |
| `gradientType` | Gradient type (`GradientDrawableGradientType`): `'linearGradient'`, `'radialGradient'`, or `'sweepGradient'` |
| `orientation` | Linear gradient orientation (`GradientDrawableOrientation`): `'topBottom'`, `'trBl'`, `'rightLeft'`, `'brTl'`, `'bottomTop'`, `'blTr'`, `'leftRight'`, or `'tlBr'` |
| `gradientCenterX` <small>read-only</small> | Normalized gradient center X (`0`–`1`) |
| `gradientCenterY` <small>read-only</small> | Normalized gradient center Y (`0`–`1`) |
| `gradientRadius` | Radial gradient radius in px |
| `innerRadius` | Ring inner radius in px |
| `innerRadiusRatio` | Ring inner radius as a ratio of drawable width |
| `thickness` | Ring thickness in px |
| `thicknessRatio` | Ring thickness as a ratio of drawable width |
| `useLevel` | Whether drawing scales with `Drawable.level` (`0..10000`) |

## Instance methods

| Method | Description |
| --- | --- |
| `setColor(argb)` | Sets a solid 32-bit ARGB integer fill color |
| `setColorList(colorStateList)` | Sets fill color from a [`ColorStateList`](color-state-list.md) or `null` |
| `setColors(colors, offsets?)` | Sets gradient colors (array of 32-bit ARGB integers) and optional `0`–`1` offsets (or `null`) |
| `getColors()` | Returns the gradient color array, or `null` for solid fills |
| `setCornerRadius(radius)` | Sets uniform corner radius in px |
| `setCornerRadii(radii)` | Sets 8 per-corner radii `[rx0, ry0, rx1, ry1, rx2, ry2, rx3, ry3]` in px |
| `getCornerRadii()` | Returns the 8 corner radii array, or `null` if uniform |
| `setStroke(width, color)` / `setStroke(width, color, dashWidth?, dashGap?)` | Sets stroke width (px), 32-bit ARGB integer color, and optional dash length and gap (px) |
| `setGradientCenter(x, y)` | Sets normalized gradient center `(x, y)` (`0`–`1`) |
| `setSize(width, height)` | Sets intrinsic size in px |
| `setPadding(left, top, right, bottom)` | Sets padding in px |

## Examples

```js
const grad = new GradientDrawable('leftRight', [Color.RED, Color.BLUE]);
grad.cornerRadius = 16;
grad.setStroke(4, Color.WHITE);
grad.setColors([Color.GREEN, Color.YELLOW], [0.2, 0.8]);

const ring = new GradientDrawable();
ring.shape = 'ring';
ring.useLevel = true;
ring.innerRadiusRatio = 3;
ring.thicknessRatio = 10;
ring.setColor(Color.GREEN);
ring.level = 2500;
```

## Corresponding Android API

`android.graphics.drawable.GradientDrawable`.

## See also

- [`Drawable`](drawable.md)
- [`ColorDrawable`](color-drawable.md)
- [`Color`](color.md)
- [`ColorStateList`](color-state-list.md)
- [Setting backgrounds, rounded corners, borders, and shadows](../guides/appearance.md)
