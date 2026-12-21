---
type: reference
native: android.graphics.RadialGradient
---

# `RadialGradient`

**`RadialGradient`** creates a radial gradient shader spreading outward from `(centerX, centerY)` for [`Paint.shader`](paint.md).

**Inheritance**: [`Shader`](shader.md) → `RadialGradient`

## Constructor

`new RadialGradient({ centerX, centerY, radius, colors, tileMode? })`

- `centerX`, `centerY`: Center coordinates in px.
- `radius`: Gradient radius in px; must be greater than `0` (otherwise throws `RangeError`).
- `colors`: At least two CSS color strings or `{ color, offset }` stop objects.
- `tileMode`: Optional tiling mode; defaults to `'clamp'`.

## Corresponding Android API

`android.graphics.RadialGradient`.
