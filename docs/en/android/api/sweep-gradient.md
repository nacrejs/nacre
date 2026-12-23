---
type: reference
native: android.graphics.SweepGradient
---

# `SweepGradient`

**`SweepGradient`** creates an angular sweep gradient shader around `(centerX, centerY)` for [`Paint.shader`](paint.md).

**Inheritance**: [`Shader`](shader.md) → `SweepGradient`

## Constructor

`new SweepGradient({ centerX, centerY, colors })`

- `centerX`, `centerY`: Sweep center coordinates in px.
- `colors`: At least two CSS color strings or `{ color, offset }` stop objects (`0`–`1` around the circle).

## Corresponding Android API

`android.graphics.SweepGradient`.
