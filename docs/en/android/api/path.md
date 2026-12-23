---
type: reference
native: android.graphics.Path
status: partial
---

# `Path`

**`Path`** represents a multi-contour 2D vector path of line segments, quadratic/cubic Bézier curves, and geometric shapes in px coordinates.

**Inheritance**: None.

## Constructor

`new Path()` / `new Path(src)`

Creates an empty path, or copies the contours and `fillType` of `src`.

## Instance properties

| Property | Description |
| --- | --- |
| `fillType` | Fill rule: `'winding'` (default), `'evenOdd'`, `'inverseWinding'`, or `'inverseEvenOdd'` |
| `isEmpty` <small>read-only</small> | Whether the path currently contains no contours or points |

## Instance methods

| Method | Description |
| --- | --- |
| `reset()` | Clears contours while keeping `fillType` |
| `rewind()` | Clears contours while preserving internal storage |
| `close()` | Closes the current sub-contour |
| `moveTo(x, y)` / `rMoveTo(dx, dy)` | Begins a new contour at `(x, y)` (absolute / relative) |
| `lineTo(x, y)` / `rLineTo(dx, dy)` | Appends a straight line segment |
| `quadTo(x1, y1, x2, y2)` / `rQuadTo(...)` | Appends a quadratic Bézier curve |
| `cubicTo(x1, y1, x2, y2, x3, y3)` / `rCubicTo(...)` | Appends a cubic Bézier curve |
| `arcTo(rect, startAngle, sweepAngle, options?)` | Appends an arc; optional `{ forceMoveTo }` |
| `addRect(rect, options?)` | Adds a rectangle; optional `{ direction: 'cw' \| 'ccw' }` |
| `addRoundRect(rect, radii, options?)` | Adds a rounded rectangle (single radius, `[rx, ry]`, or 8 per-corner radii) |
| `addOval(rect, options?)` | Adds an oval |
| `addCircle(x, y, radius, options?)` | Adds a circle (`radius >= 0`) |
| `addArc(rect, startAngle, sweepAngle)` | Adds an arc as a new contour |
| `addPath(src, options?)` | Copies another `Path` into this one with optional `{ dx, dy }` offset |
| `offset(dx, dy)` | Translates all contours by `(dx, dy)` |
| `op(other, op)` | Boolean operation: `'difference'`, `'intersect'`, `'union'`, `'xor'`, `'reverseDifference'` |
| `computeBounds()` | Returns the tight bounding box `{ left, top, right, bottom }` as a frozen object |

## Corresponding Android API

`android.graphics.Path`.

## See also

- [`Canvas`](canvas.md)
- [`Paint`](paint.md)
