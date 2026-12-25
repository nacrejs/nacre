---
type: reference
native: androidx.recyclerview.widget.ItemTouchHelper.Callback
status: partial
---

# `RecyclerViewItemOffsetEvent`

**`RecyclerViewItemOffsetEvent`** 表示拖着或者划着的一项动了一帧。列表上的 [`itemdragmove`](recycler-view/itemdragmove-event.md)、[`itemswipemove`](recycler-view/itemswipemove-event.md) 是它。[`dx`](recycler-view-item-offset-event/dx.md)、[`dy`](recycler-view-item-offset-event/dy.md) 是格子这一帧离它的位置多远，[`isActive`](recycler-view-item-offset-event/isactive.md) 说明手指还按没按着。

这两个事件可以取消：监听器调了 `preventDefault()`，这一帧系统不按 `dx`、`dy` 平移格子，格子留在原处，由监听器自己决定怎么画，比如只挪格子里的一层、露出底下的背景。取消只影响格子画在哪里：被取消了平移的一项照样能划走。

**继承关系**：[`Event`](event.md) → [`RecyclerViewItemEvent`](recycler-view-item-event.md) → `RecyclerViewItemOffsetEvent`

## 构造函数

[`RecyclerViewItemOffsetEvent()`](recycler-view-item-offset-event/constructor.md)

创建一个 `RecyclerViewItemOffsetEvent`。列表派发这两个事件时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`dx`](recycler-view-item-offset-event/dx.md) <small>只读</small> | 格子这一帧横着离它的位置多远，dp |
| [`dy`](recycler-view-item-offset-event/dy.md) <small>只读</small> | 格子这一帧竖着离它的位置多远，dp |
| [`isActive`](recycler-view-item-offset-event/isactive.md) <small>只读</small> | 手指还按没按着 |
| [`view`](recycler-view-item-event/view.md) <small>只读</small> | 被拖、被划的格子。继承自 `RecyclerViewItemEvent` |
| [`id`](recycler-view-item-event/id.md) <small>只读</small> | 那一项的 id。继承自 `RecyclerViewItemEvent` |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | [`itemdragmove`](recycler-view/itemdragmove-event.md)、[`itemswipemove`](recycler-view/itemswipemove-event.md) |

可以取消：列表派发的这两个事件 `cancelable` 是 `true`。`preventDefault()` 让系统这一帧不平移格子。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.swipeDirections = ['left'];
list.addEventListener('itemswipemove', (e) => {
  console.log(e.id, e.dx, e.isActive);
});
```

**效果**：格子在 `createview` 里建好、列表放进页面后，用户往左划一项时，每一帧输出一行：那一项的 id、格子往左离开原位多少 dp（负数）、手指按着时是 `true`。松手后格子划出去或者弹回来的动画里，`isActive` 是 `false`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `ItemTouchHelper.Callback.onChildDraw(c, recyclerView, viewHolder, dX, dY, actionState, isCurrentlyActive)` | `itemdragmove`、`itemswipemove` 事件 |
| 参数 `dX`、`dY`（像素） | `event.dx`、`event.dy`（dp） |
| 参数 `isCurrentlyActive` | `event.isActive` |
| 覆写 `onChildDraw()`、不调 `super` | `event.preventDefault()` |

## 参见

- [`itemdragmove`](recycler-view/itemdragmove-event.md)、[`itemswipemove`](recycler-view/itemswipemove-event.md)：什么时候派发
- [`RecyclerViewItemEvent`](recycler-view-item-event.md)：父类
- [拖动排序和滑动删除](../guides/list-drag-and-swipe.md)
