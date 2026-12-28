---
type: reference
native: androidx.recyclerview.widget.GridLayoutManager
---

# `GridLayoutManager`

**`GridLayoutManager`** 是 [`RecyclerView`](recycler-view.md) 的网格布局管理器。它继承自 [`LinearLayoutManager`](linear-layout-manager.md)，把列表项按固定列数或行数（`spanCount`）排成网格，并支持通过 `setSpanSizeLookup()` 让特定位置占据多格。

**继承关系**：[`RecyclerLayoutManager`](recycler-layout-manager.md) → [`LinearLayoutManager`](linear-layout-manager.md) → `GridLayoutManager`

## 构造函数

```js
new GridLayoutManager(activity, spanCount, orientation?, reverseLayout?)
```

- `activity`：[`Activity`](activity.md)。必传。
- `spanCount`：`number`，网格列数（竖排时）或行数（横排时）。
- `orientation`：可选 `'vertical'`（默认）或 `'horizontal'`。
- `reverseLayout`：可选 `boolean`（默认 `false`）。

## 实例属性

还继承 [`LinearLayoutManager`](linear-layout-manager.md) 的全部属性。

| 属性 | 说明 |
| --- | --- |
| `spanCount` | 每行或每列的网格跨度总数 |

## 实例方法

还继承 [`LinearLayoutManager`](linear-layout-manager.md) 的全部方法（如 `findFirstVisibleItemPosition()`、`scrollToPositionWithOffset()`）。

| 方法 | 说明 |
| --- | --- |
| `setSpanSizeLookup(lookup)` | 设置按适配器位置决定占格数的回调 `(position) => number`；传 `null` 恢复每项占 1 格；传非函数且非 `null` 抛 `TypeError` |

## 示例

```js
const glm = new GridLayoutManager(activity, 2, 'vertical', false);
glm.setSpanSizeLookup((position) => (position === 0 ? 2 : 1));
recyclerView.layoutManager = glm;
```

## 对应的 Android API

`androidx.recyclerview.widget.GridLayoutManager`。

## 参见

- [`LinearLayoutManager`](linear-layout-manager.md)
- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)
- [`RecyclerView`](recycler-view.md)
- [做一个列表](../guides/lists.md)
