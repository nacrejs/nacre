---
type: reference
native: androidx.recyclerview.widget.GridLayoutManager
---

# `GridLayoutManager`

**`GridLayoutManager`** is the grid layout manager for [`RecyclerView`](recycler-view.md). Extending [`LinearLayoutManager`](linear-layout-manager.md), it arranges items into `spanCount` columns (vertical) or rows (horizontal) and supports variable item spans via `setSpanSizeLookup()`.

**Inheritance**: [`RecyclerLayoutManager`](recycler-layout-manager.md) → [`LinearLayoutManager`](linear-layout-manager.md) → `GridLayoutManager`

## Constructor

```js
new GridLayoutManager(activity, spanCount, orientation?, reverseLayout?)
```

- `activity`: [`Activity`](activity.md). Required.
- `spanCount`: `number` of columns (when vertical) or rows (when horizontal).
- `orientation`: optional `'vertical'` (default) or `'horizontal'`.
- `reverseLayout`: optional `boolean` (default `false`).

## Instance properties

Also inherits all properties from [`LinearLayoutManager`](linear-layout-manager.md).

| Property | Description |
| --- | --- |
| `spanCount` | Number of spans per row or column |

## Instance methods

Also inherits all methods from [`LinearLayoutManager`](linear-layout-manager.md), such as `findFirstVisibleItemPosition()` and `scrollToPositionWithOffset()`.

| Method | Description |
| --- | --- |
| `setSpanSizeLookup(lookup)` | Registers a `(position) => number` callback returning how many spans an item occupies; pass `null` to reset to 1 span per item; passing a non-function throws `TypeError` |

## Examples

```js
const glm = new GridLayoutManager(activity, 2, 'vertical', false);
glm.setSpanSizeLookup((position) => (position === 0 ? 2 : 1));
recyclerView.layoutManager = glm;
```

## Corresponding Android API

`androidx.recyclerview.widget.GridLayoutManager`.

## See also

- [`LinearLayoutManager`](linear-layout-manager.md)
- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)
- [`RecyclerView`](recycler-view.md)
- [Building a list](../guides/lists.md)
