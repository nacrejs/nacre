---
type: reference
native: android.text.style.AbsoluteSizeSpan
---

# `AbsoluteSizeSpan`

**`AbsoluteSizeSpan`** sets an absolute font size for a range in [`SpannableStringBuilder`](spannable-string-builder.md).

**Inheritance**: none.

## Constructor

```js
new AbsoluteSizeSpan(size, dip?)
```

- `size`: positive integer font size (non-positive throws `RangeError`).
- `dip`: optional boolean (default `false`). When `false`, `size` is in pixels (px); when `true`, `size` is in density-independent pixels (dp).

## Instance properties

| Property | Description |
| --- | --- |
| `size` <small>read-only</small> | Font size integer |
| `dip` <small>read-only</small> | Whether `size` is interpreted in dp (`false` means px) |

## Corresponding Android API

`android.text.style.AbsoluteSizeSpan`.

## See also

- [`SpannableStringBuilder`](spannable-string-builder.md)
- [`RelativeSizeSpan`](relative-size-span.md)
