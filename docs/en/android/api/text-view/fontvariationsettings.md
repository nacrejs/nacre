---
type: reference
native: "android.widget.TextView#setFontVariationSettings"
---

# `TextView`: `fontVariationSettings` property

The **`fontVariationSettings`** property sets the axes of a variable font. A variable font is a single font file that carries parameters you can adjust continuously. Each parameter is called an **axis**, for example weight (`wght`) and width (`wdth`). Adjust an axis and the glyph shapes change continuously, not just in a few steps.

## Value

A string or `null`. The string is written the same way as CSS `font-variation-settings`: each axis is a 4-character axis name in quotes, a space, and a number, with several axes separated by commas.

```
'wght' 700
'wght' 650.5, "wdth" 80
```

- Readable: yes. What you read back is the string you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`, no axes set.
- The axis name can be in single or double quotes. The number can be fractional or negative.
- An axis the typeface doesn't have has no effect, as if it weren't written. The string you wrote is still read back as it was.
- After [`typeface`](typeface.md) changes, the axes already written are applied to the new typeface automatically and don't need to be rewritten.
- `undefined` is the same as `null`. A value of any other type is converted to a string with `String()` and then checked for syntax.

### Invalid values

Wrong syntax: no exception is thrown, a warning is printed to the console, and the value doesn't change. For example `'wght 700'` with the quotes missing:

```
[Nacre] fontVariationSettings: "wght 700" is not a valid font-variation-settings value, ignored
```

An axis name that isn't 4 characters (`"'wg' 7"`) gets the same result.

## Examples

```js
const heading = new TextView();
heading.text = 'MMMMMM';
heading.textSize = 20;
heading.fontVariationSettings = "'wght' 900";
console.log(heading.fontVariationSettings);
```

**Result**: The console prints `'wght' 900`. After being put in an activity, on a Pixel 6 (Android 17) the system's default typeface gets bolder and the whole line is wider than without it.

```js
const label = new TextView();
label.text = 'Variable font';
label.fontVariationSettings = "'wght' 700";
label.typeface = Typeface.create('sans-serif');
console.log(label.fontVariationSettings);
```

**Result**: The console prints `'wght' 700`. After the typeface changes, the axis is still applied to the new typeface.

## Corresponding Android API

`TextView.setFontVariationSettings(String)` and `getFontVariationSettings()`. Java's method returns a boolean saying whether any typeface used the axes; in JS it is a property that reads back the string you wrote. For wrong syntax Java throws an exception; in JS it is a warning and the value doesn't change.

## See also

- [`typeface`](typeface.md): the typeface
- [`fontFeatureSettings`](fontfeaturesettings.md): font features, such as tabular figures
- [`Typeface.create()`](../typeface/create.md): changing the weight by level
