---
type: reference
native: android.graphics.ColorMatrixColorFilter
---

# `ColorMatrixColorFilter`

**`ColorMatrixColorFilter`** transforms RGBA color components using a 4×5 color matrix, assignable to [`Paint.colorFilter`](paint.md) or [`Drawable.colorFilter`](drawable.md).

**Inheritance**: [`ColorFilter`](color-filter.md) → `ColorMatrixColorFilter`

## Constructor

```js
new ColorMatrixColorFilter(matrix)
```

- `matrix`: a [`ColorMatrix`](color-matrix.md) instance or a 20-element number array (throws `TypeError` if length is not 20).

## Examples

```js
const cm = new ColorMatrix();
cm.setSaturation(0);
paint.colorFilter = new ColorMatrixColorFilter(cm);
```

## Corresponding Android API

`android.graphics.ColorMatrixColorFilter`.

## See also

- [`ColorMatrix`](color-matrix.md)
- [`ColorFilter`](color-filter.md)
- [`Paint`](paint.md)
- [`Drawable`](drawable.md)
