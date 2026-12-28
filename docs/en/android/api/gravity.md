---
type: reference
native: android.view.Gravity
---

# `Gravity`

**`Gravity`** provides bitmask constants for view alignment and text gravity, used with [`LinearLayoutParams.gravity`](linear-layout-params.md), [`FrameLayoutParams.gravity`](frame-layout-params.md), and [`TextView.gravity`](text-view.md).

Combine horizontal and vertical flags using bitwise OR `|` (for example, `Gravity.TOP | Gravity.START`).

## Constructor

Not constructable. Calling `new Gravity()` throws a `TypeError`.

## Static properties

| Property | Description |
| --- | --- |
| `TOP` <small>read-only</small> | Align to the top edge |
| `BOTTOM` <small>read-only</small> | Align to the bottom edge |
| `LEFT` <small>read-only</small> | Align to the left edge |
| `RIGHT` <small>read-only</small> | Align to the right edge |
| `START` <small>read-only</small> | Align to the layout start edge (left in LTR, right in RTL) |
| `END` <small>read-only</small> | Align to the layout end edge (right in LTR, left in RTL) |
| `CENTER_HORIZONTAL` <small>read-only</small> | Center horizontally |
| `CENTER_VERTICAL` <small>read-only</small> | Center vertically |
| `CENTER` <small>read-only</small> | Center both horizontally and vertically |
| `FILL_HORIZONTAL` <small>read-only</small> | Grow horizontally to fill available space |
| `FILL_VERTICAL` <small>read-only</small> | Grow vertically to fill available space |
| `FILL` <small>read-only</small> | Grow in both axes to fill available space |

## Examples

```js
const lp = new FrameLayoutParams(
  LayoutParams.WRAP_CONTENT,
  LayoutParams.WRAP_CONTENT,
  Gravity.BOTTOM | Gravity.END,
);
textView.gravity = Gravity.CENTER;
```

## Corresponding Android API

`android.view.Gravity`.

## See also

- [`FrameLayoutParams`](frame-layout-params.md)
- [`LinearLayoutParams`](linear-layout-params.md)
- [`TextView`](text-view.md)
