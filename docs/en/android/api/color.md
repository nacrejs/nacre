---
type: reference
native: android.graphics.Color
---

# `Color`

**`Color`** provides Android 32-bit signed ARGB integer color constants and static channel helpers. Drawing, [`Drawable`](drawable.md), [`TextView`](text-view.md), and span APIs represent colors using these 32-bit integers.

**Inheritance**: none.

## Constructor

Cannot be constructed with `new`. `new Color()` throws `TypeError`.

## Static properties

| Constant | Description |
| --- | --- |
| `Color.BLACK` | Opaque black |
| `Color.BLUE` | Opaque blue |
| `Color.CYAN` | Opaque cyan |
| `Color.DKGRAY` | Dark gray |
| `Color.GRAY` | Gray |
| `Color.GREEN` | Opaque green |
| `Color.LTGRAY` | Light gray |
| `Color.MAGENTA` | Magenta |
| `Color.RED` | Opaque red |
| `Color.TRANSPARENT` | Fully transparent (`0`) |
| `Color.WHITE` | Opaque white |
| `Color.YELLOW` | Opaque yellow |

## Static methods

| Method | Description |
| --- | --- |
| `Color.argb(alpha, red, green, blue)` | Packs `0..255` channels into a 32-bit ARGB integer |
| `Color.rgb(red, green, blue)` | Packs `0..255` RGB channels with alpha `255` |
| `Color.parseColor(colorString)` | Parses `#RRGGBB`, `#AARRGGBB`, or a named Android color string |
| `Color.alpha(color)` | Extracts the alpha channel (`0..255`) |
| `Color.red(color)` | Extracts the red channel (`0..255`) |
| `Color.green(color)` | Extracts the green channel (`0..255`) |
| `Color.blue(color)` | Extracts the blue channel (`0..255`) |

## Examples

```js
const c = Color.argb(0xff, 0x12, 0x34, 0x56);
console.log(Color.alpha(c), Color.red(c), Color.green(c), Color.blue(c));
const parsed = Color.parseColor('#123456');
console.log(parsed === Color.rgb(0x12, 0x34, 0x56));
```

## Corresponding Android API

`android.graphics.Color`.

## See also

- [`ColorStateList`](color-state-list.md)
- [`ColorDrawable`](color-drawable.md)
- [`Paint`](paint.md)
