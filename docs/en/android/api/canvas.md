---
type: reference
native: android.graphics.Canvas
---

# `Canvas`

**`Canvas`** performs 2D vector, bitmap, and text drawing onto a mutable [`Bitmap`](bitmap.md). Coordinates and lengths are in pixels (px).

**Inheritance**: none.

## Constructor

```js
new Canvas()
new Canvas(bitmap)
```

- With no arguments, creates a `Canvas` without a backing bitmap; call `setBitmap()` before drawing.
- With `bitmap`, targets a mutable software [`Bitmap`](bitmap.md) (for example from `Bitmap.createBitmap()` or `bitmap.copy(..., true)`).

## Instance properties

| Property | Description |
| --- | --- |
| `width` <small>read-only</small> | Backing bitmap width in px |
| `height` <small>read-only</small> | Backing bitmap height in px |
| `density` | Canvas density |
| `saveCount` <small>read-only</small> | Current state stack depth (starts at `1`) |

## Instance methods

### Target bitmap, state stack, and transforms

| Method | Description |
| --- | --- |
| `setBitmap(bitmap)` | Binds or clears the target [`Bitmap`](bitmap.md) (`null` clears) |
| `save()` | Pushes the current matrix and clip state; returns the previous save count |
| `restore()` | Pops and restores the previous saved state |
| `restoreToCount(saveCount)` | Pops the stack back to `saveCount` |
| `translate(dx, dy)` | Translates the coordinate system in px |
| `scale(sx, sy)` / `scale(sx, sy, px, py)` | Scales the coordinate system (optionally around `(px, py)`) |
| `rotate(degrees)` / `rotate(degrees, px, py)` | Rotates clockwise in degrees (optionally around `(px, py)`) |
| `skew(sx, sy)` | Skews the coordinate system |
| `concat(matrix)` | Pre-concatenates a [`Matrix`](matrix.md) (`null` is a no-op) |
| `setMatrix(matrix)` | Replaces the current matrix with [`Matrix`](matrix.md) (`null` resets to identity) |

### Clipping

| Method | Description |
| --- | --- |
| `clipRect(rect)` / `clipRect(left, top, right, bottom)` | Intersects the clip with a [`Rect`](rect.md), [`RectF`](rect-f.md), or edge coordinates; returns whether non-empty |
| `clipOutRect(rect)` / `clipOutRect(left, top, right, bottom)` | Subtracts the rectangle from the clip; returns whether non-empty |
| `clipPath(path)` | Intersects the clip with a [`Path`](path.md) |
| `clipOutPath(path)` | Subtracts a `Path` from the clip |

### Drawing

| Method | Description |
| --- | --- |
| `drawColor(color)` | Fills the current clip with a 32-bit ARGB integer color |
| `drawARGB(a, r, g, b)` | Fills the current clip with `0..255` ARGB components |
| `drawRGB(r, g, b)` | Fills the current clip with `0..255` RGB components (alpha `255`) |
| `drawPaint(paint)` | Fills the current clip with [`Paint`](paint.md) |
| `drawPoint(x, y, paint)` | Draws a single point |
| `drawLine(startX, startY, stopX, stopY, paint)` | Draws a line segment |
| `drawRect(rect, paint)` / `drawRect(left, top, right, bottom, paint)` | Draws a rectangle from [`Rect`](rect.md), [`RectF`](rect-f.md), or edge coordinates |
| `drawRoundRect(left, top, right, bottom, rx, ry, paint)` | Draws a rounded rectangle |
| `drawOval(left, top, right, bottom, paint)` | Draws an oval inscribed in the bounds |
| `drawCircle(cx, cy, radius, paint)` | Draws a circle |
| `drawArc(left, top, right, bottom, startAngle, sweepAngle, useCenter, paint)` | Draws an arc or wedge in degrees (0° at 3 o'clock, clockwise) |
| `drawPath(path, paint)` | Draws a [`Path`](path.md) |
| `drawBitmap(bitmap, left, top, paint?)` | Draws `bitmap` with top-left at `(left, top)` |
| `drawBitmap(bitmap, matrix, paint?)` | Draws `bitmap` transformed by [`Matrix`](matrix.md) |
| `drawBitmap(bitmap, src, dst, paint?)` | Draws subset `src` ([`Rect`](rect.md) or `null`) scaled to `dst` ([`Rect`](rect.md) or [`RectF`](rect-f.md)) |
| `drawText(text, x, y, paint)` | Draws text with its baseline at `(x, y)` |

## Examples

```js
const bmp = Bitmap.createBitmap(64, 64, 'argb8888');
const canvas = new Canvas(bmp);
canvas.drawColor(Color.WHITE);

const paint = new Paint(Paint.ANTI_ALIAS_FLAG);
paint.color = Color.RED;
canvas.drawRect(0, 0, 32, 32, paint);
```

## Corresponding Android API

`android.graphics.Canvas`.

## See also

- [`Bitmap`](bitmap.md)
- [`Paint`](paint.md)
- [`Path`](path.md)
- [`Matrix`](matrix.md)
- [`Rect`](rect.md), [`RectF`](rect-f.md)
