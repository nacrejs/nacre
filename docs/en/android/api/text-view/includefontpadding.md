---
type: reference
native: "android.widget.TextView#setIncludeFontPadding"
---

# `TextView`: `includeFontPadding` property

The **`includeFontPadding`** property says whether to leave the font's extra space above the first line and below the last line. The extra space is room the font reserves for glyphs that go beyond the normal height, such as capital letters with accents and characters in some languages that extend far up and down.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`.
- `true`: the extra space is left, giving room to glyphs that extend beyond the normal height. The text gets a little more blank space above and below.
- `false`: it isn't left. The text has less blank space above and below, and the view is shorter.
- When [`firstBaselineToTopHeight`](firstbaselinetotopheight.md) or [`lastBaselineToBottomHeight`](lastbaselinetobottomheight.md) is written, the distance from the baseline to the edge is still the number you wrote and isn't affected by this property.

### Invalid values

No error. The value is converted as a truthy or falsy value: `1` gives `true`, and `''` gives `false`.

## Examples

```js
const tag = new TextView();
tag.text = 'NEW';
tag.textSize = 12;
tag.includeFontPadding = false;
console.log(tag.includeFontPadding);
```

**Result**: The console prints `false`. After being put in an activity, `tag` has no extra font space above and below, and the view is shorter than with the default.

## Corresponding Android API

`TextView.setIncludeFontPadding(boolean)` and `getIncludeFontPadding()`.

## See also

- [`firstBaselineToTopHeight`](firstbaselinetotopheight.md): set the position of the first line's baseline directly
- [`lineHeight`](lineheight.md): the line height
