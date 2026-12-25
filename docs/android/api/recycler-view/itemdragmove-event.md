---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onChildDraw"
---

# `RecyclerView`：`itemdragmove` 事件

**`itemdragmove`** 事件在被拖的那一项每动一帧时派发，带着格子这一帧离它的位置多远。

## 语法

```
list.addEventListener('itemdragmove', (event) => { })
```

## 事件对象

[`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md)，除 `type`、`target` 外带这些只读字段：

**[`dx`](../recycler-view-item-offset-event/dx.md)、[`dy`](../recycler-view-item-offset-event/dy.md)**

格子这一帧横着、竖着离它现在的位置多远，[dp](../units.md)。往下拖 `dy` 是正的。

**[`isActive`](../recycler-view-item-offset-event/isactive.md)**

手指还按着时是 `true`；松手后格子落到新位置的动画里是 `false`。

**[`view`](../recycler-view-item-event/view.md)、[`id`](../recycler-view-item-event/id.md)**

被拖的格子和那一项的 id。

- 可以取消：`cancelable` 是 `true`。监听器调了 `preventDefault()`，系统这一帧不平移格子，格子画在哪由监听器自己决定。

## 什么时候派发

- 在 [`itemdragstart`](itemdragstart-event.md) 和 [`itemdragend`](itemdragend-event.md) 之间，每一帧一次：手指拖着的时候，和松手后格子落到新位置的动画里。`itemdragend` 之后不再派发。
- 当场派发：系统画这一帧之前等监听器执行完。监听器里只做轻的事。
- `dx`、`dy` 是格子离它**现在**的位置多远，不是离拖动开始的地方多远。每越过旁边的一项、换了位置，格子的位置就变成新的那一格，`dy` 跟着变小。在 Pixel 6（Android 17）上往下拖两格半，`dy` 始终不超过一格多。
- 不取消时，系统按 `dx`、`dy` 平移格子：拖着的过程中读格子的 [`translationY`](../view/translationy.md)，读到的是屏幕上的值。松手后平移还原成 `0`。
- 拖到列表的边上，列表自己跟着滚。

## 示例

```js
const list = new RecyclerView();
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragmove', (e) => {
  if (e.view === null) return;
  const lift = e.isActive ? 1.03 : 1;
  e.view.scaleX = lift;
  e.view.scaleY = lift;
});
```

**效果**：列表放进页面后，手指拖着的那一项放大 3%，松手落位的动画里恢复原大小。系统照常平移格子。

## 对应的 Android API

`ItemTouchHelper.Callback.onChildDraw(Canvas, RecyclerView, ViewHolder, float dX, float dY, int actionState, boolean isCurrentlyActive)`，`actionState` 是 `ACTION_STATE_DRAG` 的那几次。`dX`、`dY` 是像素，这里是 dp。Java 覆写 `onChildDraw()` 不调 `super` 来改掉默认的平移，JS 里调 `preventDefault()`。

## 参见

- [`itemmove`](itemmove-event.md)：越过旁边那项、换位置
- [`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md)
