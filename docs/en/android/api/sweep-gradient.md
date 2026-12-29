---
type: reference
native: android.graphics.SweepGradient
---

# `SweepGradient`

**`SweepGradient`** creates a 360-degree angular sweep gradient shader around a center point for [`Paint.shader`](paint.md).

**Inheritance**: [`Shader`](shader.md) → `SweepGradient`

## Constructor

```js
new SweepGradient(cx, cy, color0, color1)
new SweepGradient(cx, cy, colors, positions)
```

- `cx`, `cy`: sweep center coordinates in px.
- `color0`, `color1`: start and end 32-bit ARGB integer colors.
- `colors`: array of at least 2 32-bit ARGB integer colors.
- `positions`: array of `0..1` stop positions matching `colors`, or `null` for even spacing.

## Examples

```js
const sg = new SweepGradient(50, 50, Color.RED, Color.GREEN);
```

## Corresponding Android API

`android.graphics.SweepGradient`.

## See also

- [`Shader`](shader.md)
- [`Paint`](paint.md)
- [`Color`](color.md)
