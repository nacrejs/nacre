---
type: reference
native: androidx.recyclerview.widget.LinearSnapHelper
---

# `LinearSnapHelper`

**`LinearSnapHelper`** 是 [`SnapHelper`](snap-helper.md) 的子类，在 [`RecyclerView`](recycler-view.md) 滚动结束时将最接近容器中心的一项目标居中对齐，支持在一次甩动中跨过多个表项后再吸附居中。

**继承关系**：[`SnapHelper`](snap-helper.md) → `LinearSnapHelper`

## 构造函数

```js
new LinearSnapHelper()
```

## 实例方法

继承 [`SnapHelper`](snap-helper.md) 的 `attachToRecyclerView()` 和 `findSnapView()`。

## 示例

```js
const snap = new LinearSnapHelper();
snap.attachToRecyclerView(recyclerView);

const centered = snap.findSnapView(layoutManager);
```

## 对应的 Android API

`androidx.recyclerview.widget.LinearSnapHelper`。

## 参见

- [`SnapHelper`](snap-helper.md)
- [`PagerSnapHelper`](pager-snap-helper.md)
- [`RecyclerView`](recycler-view.md)
- [做一个列表](../guides/lists.md)
