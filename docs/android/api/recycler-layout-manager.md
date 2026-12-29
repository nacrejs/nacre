---
type: reference
native: androidx.recyclerview.widget.RecyclerView.LayoutManager
---

# `RecyclerLayoutManager`

**`RecyclerLayoutManager`** 是 [`RecyclerView`](recycler-view.md) 布局管理器的抽象基类。不能直接构造，请使用其具体子类：

- [`LinearLayoutManager`](linear-layout-manager.md)：单列或单行线性布局
- [`GridLayoutManager`](grid-layout-manager.md)：网格布局
- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)：瀑布流交错网格布局

## 构造函数

不可直接构造。调用 `new RecyclerLayoutManager()` 会抛出 `TypeError`。

## 对应的 Android API

`androidx.recyclerview.widget.RecyclerView.LayoutManager`。

## 参见

- [`RecyclerView`](recycler-view.md)
- [`LinearLayoutManager`](linear-layout-manager.md)
- [`GridLayoutManager`](grid-layout-manager.md)
- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)
- [`SnapHelper`](snap-helper.md)
