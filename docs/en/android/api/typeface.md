---
type: reference
native: android.graphics.Typeface
---

# `Typeface`

**`Typeface`** represents an immutable typeface (font family, weight, and italic style) assigned to [`TextView.typeface`](text-view.md) or [`TypefaceSpan`](typeface-span.md).

**Inheritance**: none.

See [Displaying text](../guides/text.md) for font and weight examples.

## Constructor

Cannot be constructed with `new`. `new Typeface()` throws `TypeError`; obtain instances via static properties or factory methods.

## Static properties

| Constant | Description |
| --- | --- |
| `Typeface.DEFAULT` <small>read-only</small> | System default typeface |
| `Typeface.SANS_SERIF` <small>read-only</small> | System sans-serif typeface |
| `Typeface.SERIF` <small>read-only</small> | System serif typeface |
| `Typeface.MONOSPACE` <small>read-only</small> | System monospace typeface |

## Static methods

| Method | Description |
| --- | --- |
| `Typeface.create(family, options?)` | Creates a typeface from a `Typeface`, font family name (such as `'sans-serif'`, `'serif'`, `'monospace'`), or `null`; `options` accepts `{ weight, italic }`, where `weight` is an integer `1..1000` (out of range throws `RangeError`, non-integer throws `TypeError`) |
| `Typeface.createFromAsset(path)` | Loads a font file relative to `assets/` (for example `'fonts/tall.ttf'`); empty string throws `TypeError` |
| `Typeface.createFromFile(path)` | Loads a font file from an absolute path starting with `'/'`; relative paths throw `TypeError` |

## Instance properties

| Property | Description |
| --- | --- |
| `weight` <small>read-only</small> | Font weight (`1..1000`) |
| `isItalic` <small>read-only</small> | Whether the typeface is italic |

## Examples

```js
const boldSerif = Typeface.create(Typeface.SERIF, { weight: 700, italic: true });
console.log(boldSerif.weight, boldSerif.isItalic); // 700 true

const custom = Typeface.createFromAsset('fonts/tall.ttf');
tv.typeface = custom;
```

## Corresponding Android API

`android.graphics.Typeface`.

## See also

- [`TextView`](text-view.md)
- [`TypefaceSpan`](typeface-span.md)
- [Displaying text](../guides/text.md)
