---
type: reference
native: androidx.recyclerview.widget.StaggeredGridLayoutManager
---

# `StaggeredGridLayoutManager`

**`StaggeredGridLayoutManager`** is the staggered masonry grid layout manager for [`RecyclerView`](recycler-view.md), placing variable-sized items across multiple lanes. Combine with [`StaggeredGridLayoutManagerParams`](staggered-grid-layout-manager-params.md) (`fullSpan = true`) for full-width headers or banners.

**Inheritance**: [`RecyclerLayoutManager`](recycler-layout-manager.md) → `StaggeredGridLayoutManager`

## Constructor

```js
new StaggeredGridLayoutManager(spanCount, orientation?)
```

- `spanCount`: `number` of columns (vertical) or rows (horizontal).
- `orientation`: optional `'vertical'` (default) or `'horizontal'`.

## Instance properties

| Property | Description |
| --- | --- |
| `spanCount` | Number of lanes (columns or rows) |
| `orientation` | Layout orientation: `'vertical'` or `'horizontal'` |
| `reverseLayout` | Whether items are laid out in reverse order |
| `gapStrategy` | Gap handling strategy: `'none'` or `'moveItemsBetweenSpans'` |

## Instance methods

| Method | Description |
| --- | --- |
| `scrollToPositionWithOffset(position, offset)` | Scrolls `position` so its leading edge sits `offset` (`px`) from the container start |
| `invalidateSpanAssignments()` | Invalidates cached span assignments so they are recomputed on the next layout pass |
| `findFirstVisibleItemPositions()` | Returns a `number[]` of length `spanCount` with the first visible position per lane |
| `findFirstCompletelyVisibleItemPositions()` | Returns a `number[]` with the first completely visible position per lane |
| `findLastVisibleItemPositions()` | Returns a `number[]` with the last visible position per lane |
| `findLastCompletelyVisibleItemPositions()` | Returns a `number[]` with the last completely visible position per lane |

## Examples

```js
const sglm = new StaggeredGridLayoutManager(2, 'vertical');
sglm.gapStrategy = 'none';
recyclerView.layoutManager = sglm;

const firstPositions = sglm.findFirstVisibleItemPositions();
console.log(firstPositions);
```

## Corresponding Android API

`androidx.recyclerview.widget.StaggeredGridLayoutManager`.

## See also

- [`StaggeredGridLayoutManagerParams`](staggered-grid-layout-manager-params.md)
- [`RecyclerLayoutManager`](recycler-layout-manager.md)
- [`RecyclerView`](recycler-view.md)
- [Building a list](../guides/lists.md)
