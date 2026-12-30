---
type: reference
native: android.view.View.MeasureSpec
---

# `ViewMeasureSpec`

**`ViewMeasureSpec`** corresponds to Android `View.MeasureSpec` for encoding and decoding measurement specs passed to [`View.measure()`](view.md#instance-methods).

**Inheritance**: none.

## Constructor

Cannot be constructed with `new`.

## Static constants

| Constant | Description |
| --- | --- |
| `UNSPECIFIED` | Unconstrained measurement |
| `EXACTLY` | Exact measurement |
| `AT_MOST` | Upper-bounded measurement |

## Static methods

| Method | Description |
| --- | --- |
| `makeMeasureSpec(size, mode)` | Builds a packed measure spec integer from `size` (px) and `mode` (`'unspecified' \| 'exactly' \| 'atMost'`) |
| `getMode(measureSpec)` | Extracts `'unspecified' \| 'exactly' \| 'atMost'` from `measureSpec` |
| `getSize(measureSpec)` | Extracts the pixel size from `measureSpec` |

## Examples

```js
const wSpec = ViewMeasureSpec.makeMeasureSpec(320, 'exactly');
const hSpec = ViewMeasureSpec.makeMeasureSpec(480, 'atMost');
view.measure(wSpec, hSpec);
console.log(view.measuredWidth, view.measuredHeight);
```

## Corresponding Android API

`android.view.View.MeasureSpec`.

## See also

- [`View`](view.md)
