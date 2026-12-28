---
type: reference
native: android.graphics.RadialGradient
---

# `RadialGradient`

**`RadialGradient`** creates a radial gradient shader radiating from a center point for [`Paint.shader`](paint.md).

**Inheritance**: [`Shader`](shader.md) → `RadialGradient`

## Constructor

```js
new RadialGradient(centerX, centerY, radius, centerColor, edgeColor, tile)
new RadialGradient(centerX, centerY, radius, colors, stops, tile)
```

- `centerX`, `centerY`: center coordinates in px.
- `radius`: gradient radius in px (must be greater than `0`).
- `centerColor`, `edgeColor`: center and edge 32-bit ARGB integer colors.
- `colors`: array of at least 2 32-bit ARGB integer colors.
- `stops`: array of `0..1` stop positions matching `colors`, or `null` for even spacing.
- `tile`: tile mode (`ShaderTileMode`): `'clamp'`, `'repeat'`, `'mirror'`, or `'decal'` (Android 12+).

## Examples

```js
const rg = new RadialGradient(50, 50, 50, Color.WHITE, Color.BLACK, 'mirror');
```

## Corresponding Android API

`android.graphics.RadialGradient`.

## See also

- [`Shader`](shader.md)
- [`Paint`](paint.md)
- [`Color`](color.md)
