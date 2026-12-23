---
type: reference
native: android.text.style.AbsoluteSizeSpan
---

# `AbsoluteSizeSpan`

**`AbsoluteSizeSpan`** sets an absolute font size in dp for a range in [`SpannableStringBuilder`](spannable-string-builder.md).

**Inheritance**: None.

## Constructor

`new AbsoluteSizeSpan(size, options?)`

- `size`: Font size in dp; must be greater than `0` (otherwise throws `RangeError`).
- `options.fontScaling`: Whether to scale with the system font size; defaults to `true` (matching [`TextView.fontScaling`](text-view/fontscaling.md)).

## Instance properties

| Property | Description |
| --- | --- |
| `size` <small>read-only</small> | Font size in dp |
| `fontScaling` <small>read-only</small> | Whether the size scales with system font size |

## Corresponding Android API

`android.text.style.AbsoluteSizeSpan`.
