---
type: reference
native: android.graphics.LinearGradient
---

# `LinearGradient`

**`LinearGradient`** creates a linear gradient shader along a line segment for [`Paint.shader`](paint.md).

**Inheritance**: [`Shader`](shader.md) → `LinearGradient`

## Constructor

```js
new LinearGradient(x0, y0, x1, y1, color0, color1, tile)
new LinearGradient(x0, y0, x1, y1, colors, positions, tile)
```

- `x0`, `y0`, `x1`, `y1`: start and end coordinates in px.
- `color0`, `color1`: start and end 32-bit ARGB integer colors (see [`Color`](color.md)).
- `colors`: array of at least 2 32-bit ARGB integer colors.
- `positions`: array of `0..1` stop positions matching `colors`, or `null` for even spacing.
- `tile`: tile mode (`ShaderTileMode`): `'clamp'`, `'repeat'`, `'mirror'`, or `'decal'` (Android 12+).

## Examples

```js
const lg = new LinearGradient(0, 0, 100, 100, [Color.RED, Color.BLUE], null, 'clamp');
const paint = new Paint(Paint.ANTI_ALIAS_FLAG);
paint.shader = lg;
```

## Corresponding Android API

`android.graphics.LinearGradient`.

## See also

- [`Shader`](shader.md)
- [`Paint`](paint.md)
- [`Color`](color.md)
