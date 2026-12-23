---
type: reference
native: android.text.style.RelativeSizeSpan
---

# `RelativeSizeSpan`

**`RelativeSizeSpan`** scales the font size of a range in [`SpannableStringBuilder`](spannable-string-builder.md) by `proportion`.

**Inheritance**: None.

## Constructor

`new RelativeSizeSpan(proportion)`

`proportion` must be greater than `0` (otherwise throws `RangeError`).

## Instance properties

| Property | Description |
| --- | --- |
| `proportion` <small>read-only</small> | Size multiplier |

## Corresponding Android API

`android.text.style.RelativeSizeSpan`.
