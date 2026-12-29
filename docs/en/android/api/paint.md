---
type: reference
native: android.graphics.Paint
---

# `Paint`

**`Paint`** holds color, stroke, shader, filter, and typography settings for drawing onto a [`Canvas`](canvas.md). Lengths are in pixels (px).

**Inheritance**: none.

## Constructor

```js
new Paint()
new Paint(flags)
new Paint(paint)
```

- With no arguments, creates a `Paint` with default settings.
- `flags`: bitmask of `Paint` flag constants such as `Paint.ANTI_ALIAS_FLAG`.
- `paint`: copies settings from another `Paint`.

## Static properties

| Constant | Description |
| --- | --- |
| `Paint.ANTI_ALIAS_FLAG` | Enables anti-aliasing |
| `Paint.FILTER_BITMAP_FLAG` | Enables bilinear bitmap filtering |
| `Paint.DITHER_FLAG` | Enables dithering |
| `Paint.FAKE_BOLD_TEXT_FLAG` | Enables synthetic bold text |
| `Paint.STRIKE_THRU_TEXT_FLAG` | Draws a strikethrough line through text |
| `Paint.UNDERLINE_TEXT_FLAG` | Draws an underline beneath text |

## Instance properties

| Property | Description |
| --- | --- |
| `color` | 32-bit ARGB integer color (see [`Color`](color.md)) |
| `alpha` | Alpha channel as an integer `0..255` |
| `flags` | Array of active `PaintFlags` strings (`'antiAliasFlag'`, `'filterBitmapFlag'`, `'ditherFlag'`, `'underlineTextFlag'`, `'strikeThruTextFlag'`, `'fakeBoldTextFlag'`, `'linearTextFlag'`, `'subpixelTextFlag'`, `'embeddedBitmapTextFlag'`, `'textRunFlagLeftEdge'`, `'textRunFlagRightEdge'`) |
| `style` | Drawing style: `'fill'`, `'stroke'`, or `'fillAndStroke'` |
| `strokeWidth` | Stroke width in px |
| `strokeCap` | Stroke cap: `'butt'`, `'round'`, or `'square'` |
| `strokeJoin` | Stroke join: `'miter'`, `'round'`, or `'bevel'` |
| `strokeMiter` | Miter limit ratio |
| `isAntiAlias` | Whether anti-aliasing is enabled |
| `isDither` | Whether dithering is enabled |
| `isFilterBitmap` | Whether bitmap filtering is enabled |
| `shader` | [`Shader`](shader.md) or `null` |
| `colorFilter` | [`ColorFilter`](color-filter.md) or `null` |
| `maskFilter` | [`MaskFilter`](mask-filter.md) or `null` |
| `textSize` | Text size in px |
| `textAlign` | Horizontal text alignment: `'left'`, `'center'`, or `'right'` |
| `letterSpacing` | Letter spacing in em |
| `isFakeBoldText` | Whether fake bold text is enabled |
| `isUnderlineText` | Whether text underline is enabled |
| `isStrikeThruText` | Whether text strikethrough is enabled |
| `shadowLayerRadius` <small>read-only</small> | Shadow layer blur radius in px |
| `shadowLayerDx` <small>read-only</small> | Shadow layer horizontal offset in px |
| `shadowLayerDy` <small>read-only</small> | Shadow layer vertical offset in px |
| `shadowLayerColor` <small>read-only</small> | Shadow layer 32-bit ARGB integer color |

## Instance methods

| Method | Description |
| --- | --- |
| `reset()` | Resets all settings to defaults |
| `set(src)` | Copies settings from `src` |
| `setARGB(a, r, g, b)` | Sets color from `0..255` ARGB channels |
| `setShadowLayer(radius, dx, dy, shadowColor)` | Sets a shadow layer (`radius`, `dx`, `dy` in px; `shadowColor` as 32-bit ARGB integer) |
| `clearShadowLayer()` | Clears the shadow layer |
| `getShader()` / `setShader(shader)` | Gets or sets [`Shader`](shader.md) (`setShader` returns the shader or `null`) |
| `getColorFilter()` / `setColorFilter(filter)` | Gets or sets [`ColorFilter`](color-filter.md) |
| `getMaskFilter()` / `setMaskFilter(filter)` | Gets or sets [`MaskFilter`](mask-filter.md) |
| `measureText(text)` | Returns the advance width of `text` in px |
| `ascent()` | Distance above baseline (negative) in px |
| `descent()` | Distance below baseline (positive) in px |
| `getFontSpacing()` | Recommended line spacing in px |

## Examples

```js
const paint = new Paint(Paint.ANTI_ALIAS_FLAG);
paint.color = Color.BLUE;
paint.style = 'fill';
paint.strokeWidth = 6;
paint.strokeCap = 'round';
paint.textSize = 24;
console.log(paint.measureText('ABC'));
```

## Corresponding Android API

`android.graphics.Paint`.

## See also

- [`Canvas`](canvas.md)
- [`Shader`](shader.md)
- [`ColorFilter`](color-filter.md)
- [`MaskFilter`](mask-filter.md)
- [`Color`](color.md)
