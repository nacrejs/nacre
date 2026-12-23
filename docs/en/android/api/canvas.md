---
type: reference
native: android.graphics.Canvas
status: partial
---

# `Canvas`

**`Canvas`** draws 2D vectors, bitmaps, and text into a mutable software [`Bitmap`](bitmap.md). Coordinates and lengths are in pixels (`px`), matching the bitmap's pixel grid.

After drawing through a `Canvas`, views already displaying that `Bitmap` inside a [`BitmapDrawable`](bitmap-drawable.md) invalidate and redraw automatically.

**Inheritance**: None.

## Constructor

`new Canvas(bitmap)`

`bitmap` must be a mutable software [`Bitmap`](bitmap.md) (such as from `Bitmap.createBitmap({ width, height })` or `bitmap.copy({ isMutable: true })`):

- Passing an immutable bitmap throws `DOMException` (`NoModificationAllowedError`).
- Passing a `'hardware'` or recycled `Bitmap` throws `DOMException` (`InvalidStateError`).

## Instance properties

| Property | Description |
| --- | --- |
| `width` <small>read-only</small> | Backing bitmap width in px |
| `height` <small>read-only</small> | Backing bitmap height in px |
| `saveCount` <small>read-only</small> | Current transform/clip stack depth; starts at `1` |

## Instance methods

Once [`recycle()`](bitmap/recycle.md) has been called on the backing bitmap, any drawing, transform, or clip call throws `InvalidStateError`.

### State stack and transforms

| Method | Description |
| --- | --- |
| `save()` | Saves current transform and clip; returns depth before the save |
| `saveLayer(paint, bounds?)` | Saves an offscreen layer; `paint` may be `null` |
| `restore()` | Pops and restores the previous saved state |
| `restoreToCount(saveCount)` | Pops states back to `saveCount` (`>= 1`) |
| `translate(dx, dy)` | Translates the coordinate origin in px |
| `scale(sx, sy, options?)` | Scales coordinates; optional `{ px, py }` sets the pivot |
| `rotate(degrees, options?)` | Rotates clockwise in degrees; optional `{ px, py }` sets the pivot |
| `skew(sx, sy)` | Skews coordinates by `(sx, sy)` |

### Clipping

| Method | Description |
| --- | --- |
| `clipRect(rect)` | Intersects the current clip with `{ left, top, right, bottom }` |
| `clipOutRect(rect)` | Subtracts `{ left, top, right, bottom }` from the clip |
| `clipPath(path)` | Intersects the current clip with [`Path`](path.md) |
| `clipOutPath(path)` | Subtracts a `Path` from the clip |

### Drawing

| Method | Description |
| --- | --- |
| `drawColor(color, options?)` | Fills the current clip with a CSS color; optional `{ mode }` blend mode |
| `drawPoint(x, y, paint)` | Draws a point using [`Paint`](paint.md) |
| `drawLine(startX, startY, stopX, stopY, paint)` | Draws a line segment |
| `drawRect(rect, paint)` | Draws `{ left, top, right, bottom }` |
| `drawRoundRect(rect, rx, ry, paint)` | Draws a rounded rectangle |
| `drawCircle(cx, cy, radius, paint)` | Draws a circle |
| `drawOval(rect, paint)` | Draws an oval inscribed in `rect` |
| `drawArc(rect, startAngle, sweepAngle, useCenter, paint)` | Draws an arc or wedge (degrees, 0° at 3 o'clock, clockwise) |
| `drawPath(path, paint)` | Draws a [`Path`](path.md) |
| `drawBitmap(bitmap, left, top, paint?)` | Draws a software `Bitmap` (`'hardware'` or recycled throws `InvalidStateError`) |
| `drawBitmapRect(bitmap, src, dst, paint?)` | Scales `src` (`{ x, y, width, height }` or `null`) into `dst` |
| `drawText(text, x, y, paint)` | Draws text with baseline at `(x, y)` |
| `drawTextOnPath(text, path, paint, options?)` | Draws text along a `Path`; optional `{ hOffset, vOffset }` |

## Examples

```js
const bmp = Bitmap.createBitmap({ width: 120, height: 120 });
const canvas = new Canvas(bmp);
const paint = new Paint();
paint.isAntiAlias = true;
paint.color = '#1976d2';
canvas.drawCircle(60, 60, 48, paint);

const view = new ImageView();
view.drawable = new BitmapDrawable(bmp);
```

## Corresponding Android API

`android.graphics.Canvas`.

## See also

- [`Bitmap`](bitmap.md)
- [`Paint`](paint.md)
- [`Path`](path.md)
- [`Shader`](shader.md)
