---
type: reference
native: androidx.recyclerview.widget.RecyclerView.Adapter
---

# `RecyclerAdapter`

**`RecyclerAdapter`** 为 [`RecyclerView`](recycler-view.md) 提供列表项数量、多种视图类型映射以及同步的视图创建、绑定和回收回调。

通过将 `adapter` 赋值给 `recyclerView.adapter` 连接列表；数据变更时更新 `itemCount` 并调用对应的 `notify*()` 方法局部或全量刷新，不再使用时调用 `dispose()` 释放原生回调引用。

## 构造函数

```js
new RecyclerAdapter(options)
```

`options` 必须是对象（否则抛 `TypeError`），支持以下字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `itemCount` | `number` | 可选，初始条目总数，默认 `0` |
| `hasStableIds` | `boolean` | 可选，是否启用稳定条目 ID（需在绑定到 `RecyclerView` 前设置，或与 `hasStableIds` 属性配合），默认 `false` |
| `onCreateView` | `(viewType: number) => View` | **必传**，按 `viewType` 创建并返回一个新的 [`View`](view.md)（非函数抛 `TypeError`） |
| `onBindView` | `(view: View, position: number) => void` | **必传**，将第 `position` 项数据绑定到复用视图 `view` 上（非函数抛 `TypeError`） |
| `onViewRecycled` | `(view: View) => void \| null` | 可选，视图被回收到池中时调用 |
| `onGetItemViewType` | `(position: number) => number \| null` | 可选，返回第 `position` 项的整数视图类型编号 |
| `onGetItemId` | `(position: number) => number \| null` | 可选，返回第 `position` 项的稳定整数 ID |

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `itemCount` | 当前列表项总数；增删条目时需在调用 `notifyItemInserted` / `notifyItemRemoved` 等通知方法前更新该值 |
| `hasStableIds` | 是否启用稳定条目 ID |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `getItemId(position)` | 返回第 `position` 项的稳定 ID（未提供 `onGetItemId` 时为 `-1`） |
| `notifyDataSetChanged()` | 通知列表整体数据已变更，重新绑定所有可见项 |
| `notifyItemChanged(position)` | 通知第 `position` 项内容已变更 |
| `notifyItemInserted(position)` | 通知在 `position` 处插入了一项 |
| `notifyItemRemoved(position)` | 通知在 `position` 处移除了第 `position` 项 |
| `notifyItemMoved(fromPosition, toPosition)` | 通知条目从 `fromPosition` 移动到 `toPosition` |
| `notifyItemRangeChanged(positionStart, itemCount)` | 通知从 `positionStart` 起连续 `itemCount` 项内容已变更 |
| `notifyItemRangeInserted(positionStart, itemCount)` | 通知从 `positionStart` 起插入了连续 `itemCount` 项 |
| `notifyItemRangeRemoved(positionStart, itemCount)` | 通知从 `positionStart` 起移除了连续 `itemCount` 项 |
| `dispose()` | 释放适配器持有的原生句柄与视图映射缓存，并将 `itemCount` 置为 `0` |

## 示例

```js
const adapter = new RecyclerAdapter({
  itemCount: 30,
  onGetItemViewType(pos) {
    return pos % 2;
  },
  onCreateView(viewType) {
    const row = new TextView(activity);
    row.setPadding(24, 24, 24, 24);
    row.minimumHeight = viewType === 0 ? 120 : 160;
    return row;
  },
  onBindView(view, position) {
    if (view instanceof TextView) {
      view.text = 'Row #' + position;
    }
  },
});
recyclerView.adapter = adapter;
```

## 对应的 Android API

`androidx.recyclerview.widget.RecyclerView.Adapter`。

## 参见

- [`RecyclerView`](recycler-view.md)
- [`LinearLayoutManager`](linear-layout-manager.md)
- [做一个列表](../guides/lists.md)
