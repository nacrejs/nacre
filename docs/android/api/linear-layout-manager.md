---
type: reference
native: androidx.recyclerview.widget.LinearLayoutManager
---

# `LinearLayoutManager`

**`LinearLayoutManager`** 是 [`RecyclerView`](recycler-view.md) 的单列或单行线性布局管理器，把列表项按顺序沿竖直或水平方向依次排布。

**继承关系**：[`RecyclerLayoutManager`](recycler-layout-manager.md) → `LinearLayoutManager`

## 构造函数

```js
new LinearLayoutManager(activity, orientation?, reverseLayout?)
```

- `activity`：[`Activity`](activity.md)。必传。
- `orientation`：可选 `'vertical'`（默认）或 `'horizontal'`；传非法字符串抛 `TypeError`。
- `reverseLayout`：可选 `boolean`（默认 `false`），是否从末尾反向排布。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `orientation` | 排布方向：`'vertical'` 或 `'horizontal'` |
| `reverseLayout` | 是否反向排布 |
| `stackFromEnd` | 内容不足一屏时是否从末尾开始堆叠 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `findFirstVisibleItemPosition()` | 返回第一个可见（含部分可见）项的适配器位置；不可见时返回 `-1` |
| `findFirstCompletelyVisibleItemPosition()` | 返回第一个完整可见项的适配器位置；没有时返回 `-1` |
| `findLastVisibleItemPosition()` | 返回最后一个可见（含部分可见）项的适配器位置；不可见时返回 `-1` |
| `findLastCompletelyVisibleItemPosition()` | 返回最后一个完整可见项的适配器位置；没有时返回 `-1` |
| `scrollToPositionWithOffset(position, offset)` | 滚到指定 `position` 项，使其起始边距离容器开头 `offset`（`px`） |

## 示例

```js
const llm = new LinearLayoutManager(activity, 'vertical', false);
recyclerView.layoutManager = llm;

const first = llm.findFirstVisibleItemPosition();
const last = llm.findLastVisibleItemPosition();
llm.scrollToPositionWithOffset(10, 32);
```

## 对应的 Android API

`androidx.recyclerview.widget.LinearLayoutManager`。

## 参见

- [`RecyclerLayoutManager`](recycler-layout-manager.md)
- [`GridLayoutManager`](grid-layout-manager.md)
- [`RecyclerView`](recycler-view.md)
- [做一个列表](../guides/lists.md)
