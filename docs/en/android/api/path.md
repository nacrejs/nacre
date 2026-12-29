---
type: reference
native: android.graphics.Path
---

# `Path`

**`Path`** describes multi-contour 2D vector paths built from line segments, quadratic/cubic Bézier curves, and geometric primitives in pixel coordinates (px).

**Inheritance**: none.

## Constructor

```js
new Path()
new Path(src?)
```

Creates an empty path, or copies contours and fill rule when passed another `Path`.

## Instance properties

| Property | Description |
| --- | --- |
| `fillType` | Fill rule (`PathFillType`): `'winding'`, `'evenOdd'`, `'inverseWinding'`, or `'inverseEvenOdd'` |
| `isEmpty` <small>read-only</small> | Whether the path contains no contours |
| `isInverseFillType` <small>read-only</small> | Whether `fillType` is an inverse fill type |

## Instance methods

| Method | Description |
| --- | --- |
| `reset()` | Clears contours and resets `fillType` |
| `rewind()` | Clears contours while reusing internal storage and keeping `fillType` |
| `close()` | Closes the current contour |
| `moveTo(x, y)` / `rMoveTo(dx, dy)` | Moves the current point (absolute / relative) |
| `lineTo(x, y)` / `rLineTo(dx, dy)` | Appends a line segment (absolute / relative) |
| `quadTo(x1, y1, x2, y2)` / `rQuadTo(dx1, dy1, dx2, dy2)` | Appends a quadratic Bézier curve (absolute / relative) |
| `cubicTo(x1, y1, x2, y2, x3, y3)` / `rCubicTo(x1, y1, x2, y2, x3, y3)` | Appends a cubic Bézier curve (absolute / relative) |
| `arcTo(left, top, right, bottom, startAngle, sweepAngle, forceMoveTo)` / `arcTo(oval, startAngle, sweepAngle, forceMoveTo)` | Appends an arc (`oval` is [`RectF`](rect-f.md)) |
| `addRect(left, top, right, bottom, dir)` / `addRect(rect, dir)` | Adds a rectangle with winding direction `dir` (`'cw'` or `'ccw'`; `rect` is [`RectF`](rect-f.md)) |
| `addRoundRect(left, top, right, bottom, rx, ry, dir)` / `addRoundRect(rect, rx, ry, dir)` | Adds a rounded rectangle with corner radii `rx`, `ry` in px |
| `addOval(left, top, right, bottom, dir)` / `addOval(oval, dir)` | Adds an oval |
| `addCircle(x, y, radius, dir)` | Adds a circle |
| `addArc(left, top, right, bottom, startAngle, sweepAngle)` / `addArc(oval, startAngle, sweepAngle)` | Adds an arc as a new contour |
| `addPath(src)` / `addPath(src, dx, dy)` / `addPath(src, matrix)` | Appends `src`, optionally translated by `(dx, dy)` or transformed by [`Matrix`](matrix.md) |
| `offset(dx, dy)` | Translates the entire path |
| `transform(matrix)` | Transforms the path in place by [`Matrix`](matrix.md) |
| `op(path, op)` | Performs a boolean path operation (`PathOp`): `'difference'`, `'intersect'`, `'reverseDifference'`, `'union'`, or `'xor'` |

## Examples

```js
const path = new Path();
path.addRect(10, 10, 40, 40, 'cw');
path.close();
console.log(path.isEmpty); // false
```

## Corresponding Android API

`android.graphics.Path`.

## See also

- [`Canvas`](canvas.md)
- [`Paint`](paint.md)
- [`Matrix`](matrix.md)
- [`RectF`](rect-f.md)
