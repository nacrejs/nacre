---
type: reference
native: android.graphics.Rect
---

# `Rect`

**`Rect`** represents a 2D integer rectangle defined by four edge coordinates (`left`, `top`, `right`, `bottom`) in pixels (px). It is commonly used with [`Canvas`](canvas.md) clipping and drawing, [`Drawable.setBounds()`](drawable.md), and [`AImageDecoder`](a-image-decoder.md) crop bounds.

**Inheritance**: none.

## Constructor

```js
new Rect()
new Rect(src)
new Rect(left, top, right, bottom)
```

- With no arguments, creates an empty `(0, 0, 0, 0)` rectangle.
- With another `Rect`, copies its coordinates.
- With four integers, sets `left`, `top`, `right`, and `bottom`.

## Static methods

| Method | Description |
| --- | --- |
| `Rect.intersects(a, b)` | Returns whether two `Rect` instances intersect without modifying either |

## Instance properties

| Property | Description |
| --- | --- |
| `left` | Left edge (integer, px) |
| `top` | Top edge (integer, px) |
| `right` | Right edge (integer, px) |
| `bottom` | Bottom edge (integer, px) |

## Instance methods

| Method | Description |
| --- | --- |
| `width()` | Width (`right - left`) |
| `height()` | Height (`bottom - top`) |
| `centerX()` / `centerY()` | Integer center coordinates |
| `exactCenterX()` / `exactCenterY()` | Floating-point exact center coordinates |
| `isEmpty()` | Returns `true` if `left >= right` or `top >= bottom` |
| `setEmpty()` | Resets to `(0, 0, 0, 0)` |
| `sort()` | Swaps `left`/`right` or `top`/`bottom` if inverted |
| `set(src)` / `set(left, top, right, bottom)` | Sets all four edge coordinates |
| `offset(dx, dy)` | Translates by `(dx, dy)` |
| `offsetTo(newLeft, newTop)` | Moves the top-left corner to `(newLeft, newTop)` keeping width and height |
| `inset(dx, dy)` | Insets edges inward (negative values expand outward) |
| `contains(x, y)` / `contains(left, top, right, bottom)` / `contains(r)` | Returns whether the point or rectangle lies inside this `Rect` |
| `intersect(left, top, right, bottom)` / `intersect(r)` | If intersecting, updates this `Rect` to the intersection and returns `true` |
| `intersects(left, top, right, bottom)` | Returns whether this `Rect` intersects the given bounds without modifying it |
| `union(x, y)` / `union(left, top, right, bottom)` / `union(r)` | Expands this `Rect` to enclose the point or rectangle |

## Examples

```js
const rect = new Rect(10, 20, 110, 220);
rect.offset(5, -5);
console.log(rect.left, rect.width(), rect.height());
```

## Corresponding Android API

`android.graphics.Rect`.

## See also

- [`RectF`](rect-f.md)
- [`Canvas`](canvas.md)
- [`Drawable`](drawable.md)
