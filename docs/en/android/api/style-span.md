---
type: reference
native: android.text.style.StyleSpan
---

# `StyleSpan`

**`StyleSpan`** applies normal, bold, italic, or bold-italic styling to a range in [`SpannableStringBuilder`](spannable-string-builder.md).

**Inheritance**: none.

## Constructor

```js
new StyleSpan(style)
```

- `style`: style name (`SpanStyle`): `'normal'`, `'bold'`, `'italic'`, or `'boldItalic'` (invalid throws `TypeError`).

## Instance properties

| Property | Description |
| --- | --- |
| `style` <small>read-only</small> | Style name (`SpanStyle`) |

## Corresponding Android API

`android.text.style.StyleSpan`.

## See also

- [`SpannableStringBuilder`](spannable-string-builder.md)
- [`TypefaceSpan`](typeface-span.md)
