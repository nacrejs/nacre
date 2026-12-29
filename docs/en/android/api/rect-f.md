---
type: reference
native: android.graphics.RectF
---

# `RectF`

**`RectF`** represents a 2D floating-point rectangle defined by four edge coordinates (`left`, `top`, `right`, `bottom`) in pixels (px). It is commonly used with [`Canvas`](canvas.md), [`Path`](path.md), and [`Matrix.mapRect()`](matrix.md).

**Inheritance**: none.

## Constructor

```js
new RectF()
new RectF(src)
new RectF(left, top, right, bottom)
```

- With no arguments, creates an empty `(0, 0, 0, 0)` rectangle.
- `src` may be another [`RectF`](rect-f.md) or a [`Rect`](rect.md).
- With four numbers, sets `left`, `top`, `right`, and `bottom`.

## Static methods

| Method | Description |
| --- | --- |
| `RectF.intersects(a, b)` | Returns whether two `RectF` instances intersect without modifying either |

## Instance properties

| Property | Description |
| --- | --- |
| `left` | Left edge (number, px) |
| `top` | Top edge (number, px) |
| `right` | Right edge (number, px) |
| `bottom` | Bottom edge (number, px) |

## Instance methods

| Method | Description |
| --- | --- |
| `width()` | Width (`right - left`) |
| `height()` | Height (`bottom - top`) |
| `centerX()` / `centerY()` | Center coordinates |
| `isEmpty()` | Returns `true` if `left >= right` or `top >= bottom` |
| `setEmpty()` | Resets to `(0, 0, 0, 0)` |
| `sort()` | Swaps `left`/`right` or `top`/`bottom` if inverted |
| `set(src)` / `set(left, top, right, bottom)` | Sets coordinates from `RectF`, `Rect`, or four numbers |
| `offset(dx, dy)` | Translates by `(dx, dy)` |
| `offsetTo(newLeft, newTop)` | Moves the top-left corner to `(newLeft, newTop)` keeping width and height |
| `inset(dx, dy)` | Insets edges inward |
| `round(dst)` | Rounds coordinates to the nearest integer into `dst` ([`Rect`](rect.md)) |
| `roundOut(dst)` | Rounds coordinates outward into `dst` ([`Rect`](rect.md)) |
| `contains(x, y)` / `contains(left, top, right, bottom)` / `contains(r)` | Returns whether the point or rectangle lies inside this `RectF` |
| `intersect(left, top, right, bottom)` / `intersect(r)` | If intersecting, updates this `RectF` to the intersection and returns `true` |
| `intersects(left, top, right, bottom)` | Returns whether this `RectF` intersects the given bounds without modifying it |
| `union(x, y)` / `union(left, top, right, bottom)` / `union(r)` | Expands this `RectF` to enclose the point or rectangle |

## Examples

```js
const rect = new Rect(10, 20, 110, 220);
const rf = new RectF(rect);
rf.set(0, 0, 50.5, 80.5);
console.log(rf.width(), rf.height());
```

## Corresponding Android API

`android.graphics.RectF`.

## See also

- [`Rect`](rect.md)
- [`Matrix`](matrix.md)
- [`Path`](path.md)
