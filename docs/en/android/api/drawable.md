---
type: reference
native: android.graphics.drawable.Drawable
---

# `Drawable`

**`Drawable`** is the abstract base class for drawable graphics assigned to [`View.background`](view.md), [`View.foreground`](view.md), [`ImageView.drawable`](image-view.md) (or `setImageDrawable()`), or drawn onto a [`Canvas`](canvas.md) with `setBounds()` and `draw(canvas)`. Dimensions and bounds are in pixels (px).

**Inheritance**: none.

Subclasses: [`ColorDrawable`](color-drawable.md), [`GradientDrawable`](gradient-drawable.md), [`BitmapDrawable`](bitmap-drawable.md), [`AnimatedImageDrawable`](animated-image-drawable.md).

See [Setting backgrounds, rounded corners, borders, and shadows](../guides/appearance.md) for practical examples.

## Constructor

None. Calling `new Drawable()` throws `TypeError`; construct a concrete subclass instead.

## Instance properties

| Property | Description |
| --- | --- |
| `alpha` | Overall opacity as an integer `0..255` |
| `level` | Level as an integer `0..10000` (throws `RangeError` outside `0..10000`); used with [`GradientDrawable.useLevel`](gradient-drawable.md) |
| `colorFilter` | [`ColorFilter`](color-filter.md) or `null` |
| `intrinsicWidth` <small>read-only</small> | Intrinsic width in px, or `-1` if none |
| `intrinsicHeight` <small>read-only</small> | Intrinsic height in px, or `-1` if none |
| `minimumWidth` <small>read-only</small> | Suggested minimum width in px |
| `minimumHeight` <small>read-only</small> | Suggested minimum height in px |
| `isStateful` <small>read-only</small> | Whether appearance changes based on view state |
| `isVisible` <small>read-only</small> | Whether the drawable is currently visible |

## Instance methods

| Method | Description |
| --- | --- |
| `setBounds(left, top, right, bottom)` / `setBounds(bounds)` | Sets the bounding rectangle in px (four integers or a [`Rect`](rect.md)) |
| `copyBounds()` | Returns a copy of the bounds as a [`Rect`](rect.md) |
| `draw(canvas)` | Draws into the given [`Canvas`](canvas.md) |
| `setLevel(level)` | Sets the `0..10000` level (throws `RangeError` outside `0..10000`); returns whether appearance changed |
| `setTint(tintColor)` | Applies a 32-bit ARGB integer tint color |
| `setTintList(tint)` | Sets a [`ColorStateList`](color-state-list.md) tint or `null` |
| `setTintMode(tintMode)` | Sets the `PorterDuffMode` tint mode or `null` |
| `setColorFilter(filter)` | Sets a [`ColorFilter`](color-filter.md) or `null` |
| `clearColorFilter()` | Clears any active color filter |
| `invalidateSelf()` | Requests a redraw of views displaying this drawable |
| `mutate()` | Makes this drawable mutable so state changes do not affect shared instances |

## Examples

```js
const d = new ColorDrawable(Color.BLUE);
d.alpha = 128;
d.setBounds(0, 0, 100, 100);
```

## Corresponding Android API

`android.graphics.drawable.Drawable`.

## See also

- [`ColorDrawable`](color-drawable.md)
- [`GradientDrawable`](gradient-drawable.md)
- [`BitmapDrawable`](bitmap-drawable.md)
- [`AnimatedImageDrawable`](animated-image-drawable.md)
- [`ColorFilter`](color-filter.md)
- [`ColorStateList`](color-state-list.md)
