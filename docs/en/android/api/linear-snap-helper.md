---
type: reference
native: androidx.recyclerview.widget.LinearSnapHelper
---

# `LinearSnapHelper`

**`LinearSnapHelper`** is a [`SnapHelper`](snap-helper.md) subclass that aligns the closest item to the center of a [`RecyclerView`](recycler-view.md) when scrolling settles, allowing flings across multiple items.

**Inheritance**: [`SnapHelper`](snap-helper.md) → `LinearSnapHelper`

## Constructor

```js
new LinearSnapHelper()
```

## Instance methods

Inherits `attachToRecyclerView()` and `findSnapView()` from [`SnapHelper`](snap-helper.md).

## Examples

```js
const snap = new LinearSnapHelper();
snap.attachToRecyclerView(recyclerView);

const centered = snap.findSnapView(layoutManager);
```

## Corresponding Android API

`androidx.recyclerview.widget.LinearSnapHelper`.

## See also

- [`SnapHelper`](snap-helper.md)
- [`PagerSnapHelper`](pager-snap-helper.md)
- [`RecyclerView`](recycler-view.md)
- [Building a list](../guides/lists.md)
