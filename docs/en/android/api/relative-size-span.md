---
type: reference
native: android.text.style.RelativeSizeSpan
---

# `RelativeSizeSpan`

**`RelativeSizeSpan`** scales the font size of a range in [`SpannableStringBuilder`](spannable-string-builder.md) by a multiplier.

**Inheritance**: none.

## Constructor

```js
new RelativeSizeSpan(proportion)
```

- `proportion`: positive finite scale multiplier (for example `0.8` or `1.5`; otherwise throws `RangeError`).

## Instance properties

| Property | Description |
| --- | --- |
| `proportion` <small>read-only</small> | Scale multiplier |

## Corresponding Android API

`android.text.style.RelativeSizeSpan`.

## See also

- [`SpannableStringBuilder`](spannable-string-builder.md)
- [`AbsoluteSizeSpan`](absolute-size-span.md)
