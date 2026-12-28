---
type: reference
native: android.content.res.ColorStateList
---

# `ColorStateList`

**`ColorStateList`** maps view state sets to colors, used with [`View.backgroundTintList`](view.md), [`View.foregroundTintList`](view.md), [`ImageView.imageTintList`](image-view.md), [`Drawable.setTintList()`](drawable.md), and [`GradientDrawable.setColorList()`](gradient-drawable.md).

**Inheritance**: none.

## Constructor

Cannot be constructed with `new`. Use `ColorStateList.valueOf(color)` to create a single-color `ColorStateList`.

## Static methods

| Method | Description |
| --- | --- |
| `ColorStateList.valueOf(color)` | Returns a `ColorStateList` that always resolves to the 32-bit ARGB integer `color` |

## Instance properties

| Property | Description |
| --- | --- |
| `defaultColor` <small>read-only</small> | Default color (32-bit ARGB integer) |
| `isOpaque` <small>read-only</small> | Whether all state colors are opaque |
| `isStateful` <small>read-only</small> | Whether the color varies with view state |

## Instance methods

| Method | Description |
| --- | --- |
| `withAlpha(alpha)` | Returns a new `ColorStateList` with alpha replaced by the `0..255` integer `alpha` |

## Examples

```js
const csl = ColorStateList.valueOf(Color.RED);
const half = csl.withAlpha(128);
console.log(Color.alpha(half.defaultColor)); // 128
```

## Corresponding Android API

`android.content.res.ColorStateList`.

## See also

- [`Color`](color.md)
- [`Drawable`](drawable.md)
- [`ImageView`](image-view.md)
