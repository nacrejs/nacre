---
type: reference
native: androidx.recyclerview.widget.SnapHelper
---

# `SnapHelper`

**`SnapHelper`** 是 [`RecyclerView`](recycler-view.md) 滚动吸附辅助类的抽象基类，用于在手指松开后将列表自动对齐到某一项。不能直接构造，请使用具体子类：

- [`LinearSnapHelper`](linear-snap-helper.md)：松手后惯性滑行并将最接近中心的一项居中对齐
- [`PagerSnapHelper`](pager-snap-helper.md)：一次翻动一页并居中对齐

## 构造函数

不可直接构造。调用 `new SnapHelper()` 会抛出 `TypeError`。

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `attachToRecyclerView(recyclerView)` | 将吸附器绑定到指定的 [`RecyclerView`](recycler-view.md)，传 `null` 解除绑定 |
| `findSnapView(layoutManager)` | 传入当前 [`RecyclerLayoutManager`](recycler-layout-manager.md)，返回将要吸附对齐的子视图 [`View`](view.md) 或 `null` |

## 对应的 Android API

`androidx.recyclerview.widget.SnapHelper`。

## 参见

- [`LinearSnapHelper`](linear-snap-helper.md)
- [`PagerSnapHelper`](pager-snap-helper.md)
- [`RecyclerView`](recycler-view.md)
