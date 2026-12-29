---
type: reference
native: androidx.recyclerview.widget.SnapHelper
---

# `SnapHelper`

**`SnapHelper`** is the abstract base class for [`RecyclerView`](recycler-view.md) snapping helpers that align items after scrolling settles. It cannot be constructed directly; use a concrete subclass:

- [`LinearSnapHelper`](linear-snap-helper.md): centers the closest item after a fling
- [`PagerSnapHelper`](pager-snap-helper.md): snaps one page at a time like a pager

## Constructor

Not directly constructable. Calling `new SnapHelper()` throws a `TypeError`.

## Instance methods

| Method | Description |
| --- | --- |
| `attachToRecyclerView(recyclerView)` | Attaches the snap helper to a [`RecyclerView`](recycler-view.md), or detaches when `null` is passed |
| `findSnapView(layoutManager)` | Given the active [`RecyclerLayoutManager`](recycler-layout-manager.md), returns the target snap [`View`](view.md) or `null` |

## Corresponding Android API

`androidx.recyclerview.widget.SnapHelper`.

## See also

- [`LinearSnapHelper`](linear-snap-helper.md)
- [`PagerSnapHelper`](pager-snap-helper.md)
- [`RecyclerView`](recycler-view.md)
