---
type: reference
native: "android.widget.TextView#setFallbackLineSpacing"
---

# `TextView`: `isFallbackLineSpacing` property

The **`isFallbackLineSpacing`** property determines whether a line that uses a fallback font grows to fit that font. A fallback font is the font the system switches to for a character the current font doesn't have, such as the fonts for emoji, Burmese, or Tibetan. These characters are often taller, or reach further down, than Latin letters.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`.
- `true`: on a line that uses a fallback font, the extent above and below follows the fallback font, so characters on neighboring lines don't overlap.
- `false`: the extent of each line above and below follows only the current font. When characters from a fallback font are taller, they may touch the characters on the line above or below.
- Keep it `true` when the text may be in a language much taller than Latin text, such as Burmese or Tibetan.

### Invalid values

No error. The value is converted as a truthy or falsy value: `0` gives `false`.

## Examples

```js
const caption = new TextView();
caption.text = 'Hello 😀 မင်္ဂလာပါ';
caption.isFallbackLineSpacing = false;
console.log(caption.isFallbackLineSpacing);
```

**Result**: The console prints `false`. After being put in an activity, the line's height follows only the default font, and the emoji and Burmese characters may reach beyond the top and bottom of the line.

## Corresponding Android API

`TextView.setFallbackLineSpacing(boolean)` and `isFallbackLineSpacing()`.

## See also

- [`isElegantTextHeight`](iseleganttextheight.md): leaving enough room for text that reaches far up and down
- [`lineHeight`](lineheight.md): the line height
