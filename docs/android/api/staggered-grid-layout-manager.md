---
type: reference
native: androidx.recyclerview.widget.StaggeredGridLayoutManager
---

# `StaggeredGridLayoutManager`

**`StaggeredGridLayoutManager`** 是 [`RecyclerView`](recycler-view.md) 的瀑布流交错网格布局管理器，支持不同高度或宽度的表项按多列/多行交错排布。配合 [`StaggeredGridLayoutManagerParams`](staggered-grid-layout-manager-params.md) 的 `fullSpan` 可以让单行横跨全部列。

**继承关系**：[`RecyclerLayoutManager`](recycler-layout-manager.md) → `StaggeredGridLayoutManager`

## 构造函数

```js
new StaggeredGridLayoutManager(spanCount, orientation?)
```

- `spanCount`：`number`，列数（竖向）或行数（横向）。
- `orientation`：可选 `'vertical'`（默认）或 `'horizontal'`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `spanCount` | 网格列数或行数 |
| `orientation` | 排布方向：`'vertical'` 或 `'horizontal'` |
| `reverseLayout` | 是否反向排布 |
| `gapStrategy` | 瀑布流空隙处理策略：`'none'` 或 `'moveItemsBetweenSpans'` |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `scrollToPositionWithOffset(position, offset)` | 滚到指定 `position` 项，使其起始边距离容器开头 `offset`（`px`） |
| `invalidateSpanAssignments()` | 使当前列分配缓存失效，下次排版重新计算 |
| `findFirstVisibleItemPositions()` | 返回每一列/行第一个可见项位置的 `number[]`（长度为 `spanCount`） |
| `findFirstCompletelyVisibleItemPositions()` | 返回每一列/行第一个完整可见项位置的 `number[]` |
| `findLastVisibleItemPositions()` | 返回每一列/行最后一个可见项位置的 `number[]` |
| `findLastCompletelyVisibleItemPositions()` | 返回每一列/行最后一个完整可见项位置的 `number[]` |

## 示例

```js
const sglm = new StaggeredGridLayoutManager(2, 'vertical');
sglm.gapStrategy = 'none';
recyclerView.layoutManager = sglm;

const firstPositions = sglm.findFirstVisibleItemPositions();
console.log(firstPositions);
```

## 对应的 Android API

`androidx.recyclerview.widget.StaggeredGridLayoutManager`。

## 参见

- [`StaggeredGridLayoutManagerParams`](staggered-grid-layout-manager-params.md)
- [`RecyclerLayoutManager`](recycler-layout-manager.md)
- [`RecyclerView`](recycler-view.md)
- [做一个列表](../guides/lists.md)
