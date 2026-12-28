---
type: reference
native: androidx.recyclerview.widget.StaggeredGridLayoutManager.LayoutParams
---

# `StaggeredGridLayoutManagerParams`

**`StaggeredGridLayoutManagerParams`** is the layout parameters class for items managed by [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md), adding `fullSpan` so an item can span across all lanes.

**Inheritance**: [`LayoutParams`](layout-params.md) → [`MarginLayoutParams`](margin-layout-params.md) → `StaggeredGridLayoutManagerParams`

## Constructor

```js
new StaggeredGridLayoutManagerParams(width, height)
new StaggeredGridLayoutManagerParams(source)
```

- `width`, `height`: `number` in native physical pixels (`px`), or `LayoutParams.MATCH_PARENT` / `LayoutParams.WRAP_CONTENT`.
- `source`: existing [`LayoutParams`](layout-params.md) instance.

## Instance properties

Also inherits all properties and methods from [`MarginLayoutParams`](margin-layout-params.md) and [`LayoutParams`](layout-params.md).

| Property | Description |
| --- | --- |
| `fullSpan` | When `true`, the item spans across all columns (or rows), default `false` |

## Examples

```js
const lp = new StaggeredGridLayoutManagerParams(LayoutParams.MATCH_PARENT, 120);
lp.fullSpan = true;
itemView.layoutParams = lp;
```

## Corresponding Android API

`androidx.recyclerview.widget.StaggeredGridLayoutManager.LayoutParams`.

## See also

- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)
- [`MarginLayoutParams`](margin-layout-params.md)
- [`LayoutParams`](layout-params.md)
