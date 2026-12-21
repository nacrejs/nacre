---
type: reference
native: android.graphics.LinearGradient
---

# `LinearGradient`

**`LinearGradient`** creates a linear gradient shader between two points for assignment to [`Paint.shader`](paint.md).

**Inheritance**: [`Shader`](shader.md) → `LinearGradient`

## Constructor

`new LinearGradient({ x0, y0, x1, y1, colors, tileMode? })`

- `x0`, `y0`, `x1`, `y1`: Start and end coordinates in px.
- `colors`: At least two CSS color strings or `{ color, offset }` stop objects (`offset` in `0`–`1`).
- `tileMode`: Optional tiling mode outside the gradient span (`'clamp'`, `'repeat'`, `'mirror'`, and `'decal'` from Android 12). Defaults to `'clamp'`.

## Corresponding Android API

`android.graphics.LinearGradient`.
