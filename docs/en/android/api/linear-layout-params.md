---
type: reference
native: android.widget.LinearLayout.LayoutParams
---

# `LinearLayoutParams`

**`LinearLayoutParams`** is the layout parameters class for children of [`LinearLayout`](linear-layout.md), adding `weight` for flex space distribution and `gravity` for cross-axis alignment.

**Inheritance**: [`LayoutParams`](layout-params.md) → [`MarginLayoutParams`](margin-layout-params.md) → `LinearLayoutParams`

## Constructor

```js
new LinearLayoutParams(width, height)
new LinearLayoutParams(width, height, weight)
new LinearLayoutParams(source)
```

- `width`, `height`: `number` in native physical pixels (`px`), or `LayoutParams.MATCH_PARENT` / `LayoutParams.WRAP_CONTENT`.
- `weight`: optional `number` specifying flex weight (default `0`).
- `source`: existing [`LayoutParams`](layout-params.md) instance.

## Instance properties

Also inherits all properties and methods from [`MarginLayoutParams`](margin-layout-params.md) and [`LayoutParams`](layout-params.md).

| Property | Description |
| --- | --- |
| `weight` | Extra-space allocation weight; combine with `0` on the primary axis for proportional sizing |
| `gravity` | Cross-axis alignment bitmask integer using [`Gravity`](gravity.md) constants (e.g. `Gravity.CENTER_VERTICAL`) |

## Examples

```js
const lp = new LinearLayoutParams(0, LayoutParams.WRAP_CONTENT, 1);
lp.gravity = Gravity.CENTER_VERTICAL;
lp.setMargins(16, 0, 16, 0);
linearLayout.addView(child, lp);
```

## Corresponding Android API

`android.widget.LinearLayout.LayoutParams`.

## See also

- [`LinearLayout`](linear-layout.md)
- [`Gravity`](gravity.md)
- [`MarginLayoutParams`](margin-layout-params.md)
- [`LayoutParams`](layout-params.md)
