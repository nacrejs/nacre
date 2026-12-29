---
type: reference
native: androidx.recyclerview.widget.ItemTouchHelper
---

# `ItemTouchHelper`

**`ItemTouchHelper`** 为 [`RecyclerView`](recycler-view.md) 提供拖拽重排与滑动删除支持。通过传入方向位掩码（或按视图动态返回方向的回调）与事件回调构造实例，再用 `attachToRecyclerView()` 绑定到列表上。

怎么用它实现长按拖拽、拖拽手柄和滑动删除，见指南[拖动排序和滑动删除](../guides/list-drag-and-swipe.md)。

## 构造函数

```js
new ItemTouchHelper(options)
```

`options` 必须是对象（否则抛 `TypeError`），支持以下字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `dragDirs` | `number \| ((recyclerView: RecyclerView, view: View) => number)` | 允许拖拽的方向位掩码（如 `ItemTouchHelper.UP \| ItemTouchHelper.DOWN`），或按项动态返回，默认 `0` |
| `swipeDirs` | `number \| ((recyclerView: RecyclerView, view: View) => number)` | 允许滑动的方向位掩码（如 `ItemTouchHelper.START \| ItemTouchHelper.END`），或按项动态返回，默认 `0` |
| `isLongPressDragEnabled` | `boolean` | 是否允许长按表项自动开始拖拽，默认 `true` |
| `isItemViewSwipeEnabled` | `boolean` | 是否允许横向滑动自动触发划走，默认 `true` |
| `onMove` | `(recyclerView, sourceView, targetView, fromPosition, toPosition) => boolean` | 拖拽交换位置时调用；返回 `true` 表示接受此次移动（需要同时更新数据源并通知 `adapter.notifyItemMoved()`） |
| `onSwiped` | `(view, direction, position) => void` | 滑动超过阈值被划走时调用 |
| `onSelectedChanged` | `(view: View \| null, actionState: number) => void` | 选中的拖拽/滑动状态发生变化时调用 |
| `clearView` | `(recyclerView, view) => void` | 拖拽或滑动交互及复原动画完全结束后调用 |

## 静态属性

方向位掩码与状态常量：

| 属性 | 值 | 说明 |
| --- | --- | --- |
| `UP` <small>只读</small> | `1` | 向上方向标志 |
| `DOWN` <small>只读</small> | `2` | 向下方向标志 |
| `LEFT` <small>只读</small> | `4` | 向左方向标志 |
| `RIGHT` <small>只读</small> | `8` | 向右方向标志 |
| `START` <small>只读</small> | `16` | 布局起始方向标志 |
| `END` <small>只读</small> | `32` | 布局结束方向标志 |
| `ACTION_STATE_IDLE` <small>只读</small> | `0` | 空闲状态 |
| `ACTION_STATE_SWIPE` <small>只读</small> | `1` | 正在滑动状态 |
| `ACTION_STATE_DRAG` <small>只读</small> | `2` | 正在拖拽状态 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `attachToRecyclerView(recyclerView)` | 绑定到指定的 [`RecyclerView`](recycler-view.md)，传 `null` 解除绑定 |
| `startDrag(view)` | 立即开始拖拽指定列表项视图（常用于拖拽手柄，需传入列表项根视图） |
| `startSwipe(view)` | 立即开始滑动指定列表项视图 |
| `dispose()` | 释放原生句柄与 JS 回调引用 |

## 示例

```js
const touchHelper = new ItemTouchHelper({
  dragDirs: ItemTouchHelper.UP | ItemTouchHelper.DOWN,
  swipeDirs: ItemTouchHelper.START | ItemTouchHelper.END,
  onMove(rv, src, target, fromPos, toPos) {
    const [moved] = items.splice(fromPos, 1);
    items.splice(toPos, 0, moved);
    adapter.notifyItemMoved(fromPos, toPos);
    return true;
  },
  onSwiped(view, direction, position) {
    items.splice(position, 1);
    adapter.itemCount = items.length;
    adapter.notifyItemRemoved(position);
  },
});
touchHelper.attachToRecyclerView(recyclerView);
```

## 对应的 Android API

`androidx.recyclerview.widget.ItemTouchHelper` 与 `ItemTouchHelper.Callback`。

## 参见

- [`RecyclerView`](recycler-view.md)
- [`RecyclerAdapter`](recycler-adapter.md)
- [拖动排序和滑动删除](../guides/list-drag-and-swipe.md)
