---
type: reference
native: androidx.recyclerview.widget.PagerSnapHelper
---

# `PagerSnapHelper`

**`PagerSnapHelper`** is a [`SnapHelper`](snap-helper.md) subclass that snaps [`RecyclerView`](recycler-view.md) one page at a time, giving ViewPager-like single-item paging behavior.

**Inheritance**: [`SnapHelper`](snap-helper.md) → `PagerSnapHelper`

## Constructor

```js
new PagerSnapHelper()
```

## Instance methods

Inherits `attachToRecyclerView()` and `findSnapView()` from [`SnapHelper`](snap-helper.md).

## Examples

```js
const pagerSnap = new PagerSnapHelper();
pagerSnap.attachToRecyclerView(recyclerView);
```

## Corresponding Android API

`androidx.recyclerview.widget.PagerSnapHelper`.

## See also

- [`SnapHelper`](snap-helper.md)
- [`LinearSnapHelper`](linear-snap-helper.md)
- [`RecyclerView`](recycler-view.md)
- [Building a list](../guides/lists.md)
