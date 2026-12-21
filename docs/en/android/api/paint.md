---
type: reference
native: android.graphics.Paint
status: partial
---

# `Paint`

**`Paint`** holds color, stroke, blend mode, shader, and font settings used when drawing onto a [`Canvas`](canvas.md). Lengths are in pixels (`px`).

**Inheritance**: None.

## Constructor

`new Paint()`

Creates a `Paint` with Android's default settings (`'fill'`, `'#000000'`).

## Instance properties

| Property | Description |
| --- | --- |
| `color` | CSS color string (`'#rrggbb'` or `'#rrggbbaa'` when read back); defaults to `'#000000'`. Invalid colors log a warning and are ignored |
| `alpha` | Opacity from `0` to `1` (synced with `color`'s alpha channel); defaults to `1`. Out of range throws `RangeError` |
| `style` | Drawing style: `'fill'` (default), `'stroke'`, or `'fillAndStroke'` |
| `strokeWidth` | Stroke width in px (`>= 0`); defaults to `0` |
| `strokeCap` | Stroke cap style: `'butt'` (default), `'round'`, or `'square'` |
| `strokeJoin` | Stroke join style: `'miter'` (default), `'round'`, or `'bevel'` |
| `strokeMiter` | Miter limit ratio (`>= 0`); defaults to `4` |
| `isAntiAlias` | Anti-aliasing toggle; follows system default (`true` on Pixel 6 / Android 17) |
| `isDither` | Dithering toggle; defaults to `false` |
| `isFilterBitmap` | Bilinear bitmap filtering when scaling; follows system default (`true` on Pixel 6 / Android 17) |
| `shader` | [`Shader`](shader.md) or `null` (default); overrides solid color |
| `blendMode` | Porter-Duff blend mode (`PorterDuffMode`) or `null` (default) |
| `textSize` | Font size in px (`> 0`); defaults to `12` |
| `textAlign` | Text alignment relative to draw `x`: `'left'` (default), `'center'`, or `'right'` |
| `typeface` | [`Typeface`](typeface.md) or `null` (default) |
| `letterSpacing` | Letter spacing in ems; defaults to `0` |
| `isFakeBoldText` | Synthetic bold weight; defaults to `false` |
| `isUnderlineText` | Underline text; defaults to `false` |
| `isStrikeThruText` | Strikethrough text; defaults to `false` |

## Instance methods

| Method | Description |
| --- | --- |
| `measureText(text)` | Returns the advance width of `text` in px |
| `getFontMetrics()` | Returns a frozen `{ top, ascent, descent, bottom, leading }` object in px |
| `setShadowLayer(options)` | Sets drop shadow `{ radius, dx, dy, color }`, or clears it with `null` |
| `reset()` | Resets all settings to defaults and clears `shader`, `blendMode`, and `typeface` |

## Corresponding Android API

`android.graphics.Paint`.

## See also

- [`Canvas`](canvas.md)
- [`Shader`](shader.md)
- [`Typeface`](typeface.md)
