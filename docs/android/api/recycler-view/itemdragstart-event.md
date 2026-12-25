---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onSelectedChanged"
---

# `RecyclerView`：`itemdragstart` 事件

**`itemdragstart`** 事件在用户开始拖一项时派发。它是一次拖动的第一个事件。

## 语法

```
list.addEventListener('itemdragstart', (event) => { })
```

## 事件对象

[`RecyclerViewItemEvent`](../recycler-view-item-event.md)，除 `type`、`target` 外带两个只读字段：

**[`view`](../recycler-view-item-event/view.md)**

被拖的格子。

**[`id`](../recycler-view-item-event/id.md)**

被拖的那一项的 id。

- 不能取消：`cancelable` 是 `false`。

## 什么时候派发

- [`dragDirections`](dragdirections.md) 不是空数组、这一项的种类能拖（[`dragViewTypes`](dragviewtypes.md)）时，用户长按这一项（[`isLongPressDragEnabled`](islongpressdragenabled.md) 是 `true`），或者在拖把手上调了 [`startDrag()`](startdrag.md)、手指开始移动时。
- 当场派发。
- 一次拖动的事件依次是：`itemdragstart`；拖的过程中每一帧一个 [`itemdragmove`](itemdragmove-event.md)，每越过旁边的一项来一个 [`itemmove`](itemmove-event.md)；松手后格子落到新位置，最后是 [`itemdragend`](itemdragend-event.md)。

## 示例

```js
const list = new RecyclerView();
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragstart', (e) => {
  if (e.view !== null) e.view.alpha = 0.8;
});
list.addEventListener('itemdragend', (e) => {
  if (e.view !== null) e.view.alpha = 1;
});
```

**效果**：列表放进页面后，拖着的那一项变得半透明一点，松手落位后恢复。

## 对应的 Android API

`ItemTouchHelper.Callback.onSelectedChanged(ViewHolder, int actionState)`，`actionState` 是 `ACTION_STATE_DRAG` 的那一次。JS 里拖动和划动分成两个事件，不用看 `actionState`。

## 参见

- [`itemdragend`](itemdragend-event.md)
- [拖动排序和滑动删除](../../guides/list-drag-and-swipe.md)
