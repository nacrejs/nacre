---
type: reference
native: android.graphics.ColorFilter
---

# `ColorFilter`

**`ColorFilter`** is the abstract base class for color filters assigned to [`Paint.colorFilter`](paint.md) or [`Drawable.colorFilter`](drawable.md) (and `Drawable.setColorFilter()`) to transform RGBA output colors.

`new ColorFilter()` throws `TypeError`. Use one of its subclasses:

| Subclass | Description |
| --- | --- |
| [`PorterDuffColorFilter`](porter-duff-color-filter.md) | Tints using a single color and Porter-Duff mode |
| [`ColorMatrixColorFilter`](color-matrix-color-filter.md) | Transforms RGBA channels via a 4×5 color matrix |

**Inheritance**: none.

## Constructor

None. Calling `new ColorFilter()` throws `TypeError`.

## Corresponding Android API

`android.graphics.ColorFilter`.

## See also

- [`Paint`](paint.md)
- [`Drawable`](drawable.md)
