---
type: reference
native: "android.widget.TextView#setMinimumFontMetrics"
---

# `TextView`: `minimumFontMetrics` property

The **`minimumFontMetrics`** property is the minimum height every line must have, expressed as a set of font metrics. Font metrics are a set of distances measured from the baseline. The baseline is the line the characters of a line sit on: Latin letters rest on it, and letters such as `g` and `p` reach below it.

> **Note**: This property exists only from Android 15. On Android 11 to 14 views don't have it: `'minimumFontMetrics' in label` is `false`, and assigning to it doesn't throw and has no effect. Check before using it.

## Value

An object `{ ascent, descent, top, bottom, leading }`, or `null`. All five fields are required and are numbers in [dp](../units.md), measured from the baseline: negative above it, positive below it.

| Field | Meaning |
| --- | --- |
| `ascent` | From the baseline up to the top of ordinary characters; negative |
| `descent` | From the baseline down to the bottom of ordinary characters; positive |
| `top` | From the baseline up to the top of the tallest glyph in the font; negative |
| `bottom` | From the baseline down to the bottom of the lowest glyph in the font; positive |
| `leading` | The recommended extra distance between lines |

- Readable: yes. What you read back is a frozen copy with only these five fields.
- Writable: yes. It can be written while the view is free.
- Default: `null`, no minimum of your own. Then, when [`isLocalePreferredLineHeightForMinimumUsed`](islocalepreferredlineheightforminimumused.md) is `true`, every line is at least as tall as the text's language usually needs; when it is `false`, there is no minimum.
- When it is written (not `null`), every line leaves at least `ascent` above the baseline and at least `descent` below it, whatever characters the line contains, and `isLocalePreferredLineHeightForMinimumUsed` has no effect. When the characters on a line are taller, the line follows the characters.
- Numbers in the fields are converted as usual: `'4'` gives 4. Extra fields are ignored and are not read back.
- It is a fixed dp value that doesn't follow the system's font size setting. When the view is put in an activity, it is converted to pixels with the activity's density, and the runtime converts it again when the user changes the display size.

### Invalid values

- Neither an object nor `null`: throws `TypeError`, for example `minimumFontMetrics: expected an object { ascent, descent, top, bottom, leading } or null, got 5`.
- A missing field: throws `TypeError`, for example `minimumFontMetrics: leading is required`.
- A field that isn't a finite number: throws `TypeError`, for example `minimumFontMetrics.ascent: expected a finite number, got NaN`.
- After a throw the value doesn't change. `undefined` is the same as `null`.

## Examples

```js
const cell = new TextView();
cell.text = 'Price';
cell.textSize = 14;
if ('minimumFontMetrics' in cell) {
  cell.minimumFontMetrics = { ascent: -12, descent: 4, top: -14, bottom: 5, leading: 0 };
  console.log(JSON.stringify(cell.minimumFontMetrics));
}
```

**Result**: From Android 15 the console prints `{"ascent":-12,"descent":4,"top":-14,"bottom":5,"leading":0}`; on older systems it prints nothing. After being put in an activity, the line leaves at least 12 dp above the baseline and at least 4 dp below it.

## Corresponding Android API

`TextView.setMinimumFontMetrics(Paint.FontMetrics)` and `getMinimumFontMetrics()` (from Android 15). The five fields of `Paint.FontMetrics` are written as a plain object, in dp rather than pixels.

## See also

- [`isLocalePreferredLineHeightForMinimumUsed`](islocalepreferredlineheightforminimumused.md): a minimum taken from the line height the language usually needs
- [`lineHeight`](lineheight.md): the line height
- [Units](../units.md)
