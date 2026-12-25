---
type: reference
native: "android.widget.TextView#setFontFeatureSettings"
---

# `TextView`: `fontFeatureSettings` property

The **`fontFeatureSettings`** property turns font features on or off. A feature is an alternative way of drawing that an OpenType font lets you choose, such as tabular figures (`tnum`), ligatures (`liga`) and small capitals (`smcp`).

## Value

A string or `null`. The string is written the same way as CSS `font-feature-settings`: each feature is a 4-character feature name in quotes, optionally followed by a number (`1` on, `0` off, on if omitted), with several features separated by commas.

```
'tnum'
'liga' 0
'smcp', 'tnum'
```

- Readable: yes. What you read back is the string you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`, which uses the typeface's default features.
- The typeface itself has to include the feature for it to have an effect.
- `undefined` is the same as `null`. A value of any other type is converted to a string with `String()`.

### Invalid values

The runtime doesn't check the syntax and prints no warning. The string you wrote is passed to the system as it is and read back as it is.

## Examples

```js
const clock = new TextView();
clock.text = '09:41:07';
clock.fontFeatureSettings = "'tnum'";
console.log(clock.fontFeatureSettings);
```

**Result**: The console prints `'tnum'`. After being put in an activity, every digit takes the same width, so the text doesn't shift left and right as the time changes.

```js
const price = new TextView();
price.fontFeatureSettings = "'tnum', 'liga' 0";
price.fontFeatureSettings = null;
console.log(price.fontFeatureSettings);
```

**Result**: The console prints `null`. `price` goes back to the typeface's default features.

## Corresponding Android API

`TextView.setFontFeatureSettings(String)` and `getFontFeatureSettings()`.

## See also

- [`fontVariationSettings`](fontvariationsettings.md): the axes of a variable font
- [`Typeface.MONOSPACE`](../typeface/monospace.md): a typeface in which all characters have the same width
