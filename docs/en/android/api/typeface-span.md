---
type: reference
native: android.text.style.TypefaceSpan
---

# `TypefaceSpan`

**`TypefaceSpan`** applies a custom [`Typeface`](typeface.md) to a range in [`SpannableStringBuilder`](spannable-string-builder.md).

**Inheritance**: none.

## Constructor

```js
new TypefaceSpan(typeface)
```

- `typeface`: a [`Typeface`](typeface.md) instance (passing anything else throws `TypeError`).

## Instance properties

| Property | Description |
| --- | --- |
| `typeface` <small>read-only</small> | [`Typeface`](typeface.md) instance or `null` |

## Corresponding Android API

`android.text.style.TypefaceSpan(Typeface)`.

## See also

- [`SpannableStringBuilder`](spannable-string-builder.md)
- [`Typeface`](typeface.md)
