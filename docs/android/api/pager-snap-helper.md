---
type: reference
native: androidx.recyclerview.widget.PagerSnapHelper
---

# `PagerSnapHelper`

**`PagerSnapHelper`** 是 [`SnapHelper`](snap-helper.md) 的子类，让 [`RecyclerView`](recycler-view.md) 实现类似整页翻页器（ViewPager）的吸附效果：每次滑动或甩动最多翻过一页并居中对齐。

**继承关系**：[`SnapHelper`](snap-helper.md) → `PagerSnapHelper`

## 构造函数

```js
new PagerSnapHelper()
```

## 实例方法

继承 [`SnapHelper`](snap-helper.md) 的 `attachToRecyclerView()` 和 `findSnapView()`。

## 示例

```js
const pagerSnap = new PagerSnapHelper();
pagerSnap.attachToRecyclerView(recyclerView);
```

## 对应的 Android API

`androidx.recyclerview.widget.PagerSnapHelper`。

## 参见

- [`SnapHelper`](snap-helper.md)
- [`LinearSnapHelper`](linear-snap-helper.md)
- [`RecyclerView`](recycler-view.md)
- [做一个列表](../guides/lists.md)
