---
type: reference
native: android.graphics.BlurMaskFilter
---

# `BlurMaskFilter`

**`BlurMaskFilter`** blurs the alpha mask of drawn shapes when assigned to [`Paint.maskFilter`](paint.md).

**Inheritance**: [`MaskFilter`](mask-filter.md) → `BlurMaskFilter`

## Constructor

```js
new BlurMaskFilter(radius, style)
```

- `radius`: blur radius in px (must be greater than `0`).
- `style`: blur style (`BlurMaskFilterBlur`): `'normal'`, `'solid'`, `'outer'`, or `'inner'`.

## Examples

```js
const paint = new Paint(Paint.ANTI_ALIAS_FLAG);
paint.maskFilter = new BlurMaskFilter(4, 'normal');
```

## Corresponding Android API

`android.graphics.BlurMaskFilter`.

## See also

- [`MaskFilter`](mask-filter.md)
- [`Paint`](paint.md)
