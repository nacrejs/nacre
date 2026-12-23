---
type: reference
native: android.text.style.StyleSpan
---

# `StyleSpan`

**`StyleSpan`** applies normal, bold, italic, or bold-italic styling to a range in [`SpannableStringBuilder`](spannable-string-builder.md).

**Inheritance**: None.

## Constructor

`new StyleSpan(style)`

`style` must be `'normal'`, `'bold'`, `'italic'`, or `'boldItalic'`; invalid values throw `TypeError`.

## Instance properties

| Property | Description |
| --- | --- |
| `style` <small>read-only</small> | The style name |

## Corresponding Android API

`android.text.style.StyleSpan`.
