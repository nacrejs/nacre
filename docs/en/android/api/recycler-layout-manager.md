---
type: reference
native: androidx.recyclerview.widget.RecyclerView.LayoutManager
---

# `RecyclerLayoutManager`

**`RecyclerLayoutManager`** is the abstract base class for [`RecyclerView`](recycler-view.md) layout managers. It cannot be constructed directly; use one of its concrete subclasses:

- [`LinearLayoutManager`](linear-layout-manager.md): single-column or single-row linear layout
- [`GridLayoutManager`](grid-layout-manager.md): uniform or custom-span grid layout
- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md): staggered masonry grid layout

## Constructor

Not directly constructable. Calling `new RecyclerLayoutManager()` throws a `TypeError`.

## Corresponding Android API

`androidx.recyclerview.widget.RecyclerView.LayoutManager`.

## See also

- [`RecyclerView`](recycler-view.md)
- [`LinearLayoutManager`](linear-layout-manager.md)
- [`GridLayoutManager`](grid-layout-manager.md)
- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)
- [`SnapHelper`](snap-helper.md)
