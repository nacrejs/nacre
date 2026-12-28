---
type: reference
native: android.graphics.PorterDuffColorFilter
---

# `PorterDuffColorFilter`

**`PorterDuffColorFilter`** tints drawn output using a single 32-bit ARGB color and Porter-Duff mode, assignable to [`Paint.colorFilter`](paint.md) or [`Drawable.colorFilter`](drawable.md).

**Inheritance**: [`ColorFilter`](color-filter.md) → `PorterDuffColorFilter`

## Constructor

```js
new PorterDuffColorFilter(color, mode)
```

- `color`: 32-bit ARGB integer color (see [`Color`](color.md)).
- `mode`: Porter-Duff mode (`PorterDuffMode`), such as `'srcIn'`, `'srcAtop'`, or `'multiply'`.

## Examples

```js
const cf = new PorterDuffColorFilter(Color.CYAN, 'srcAtop');
paint.colorFilter = cf;
```

## Corresponding Android API

`android.graphics.PorterDuffColorFilter`.

## See also

- [`ColorFilter`](color-filter.md)
- [`Color`](color.md)
- [`Paint`](paint.md)
- [`Drawable`](drawable.md)
