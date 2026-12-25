---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onSelectedChanged"
---

# `RecyclerViewItemEvent`：`view` 属性

**`view`** 只读属性是被拖或者被划的那个格子。

## 值

一个视图，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 列表派发拖动、划动的事件时，是那一项的格子：之前某次 [`createview`](../recycler-view/createview-event.md) 里建的那个视图。同一次拖动或划动的所有事件，`view` 都是同一个对象。
- 拖动换了位置之后，还是原来那个格子，跟着这一项挪到新位置上。
- 拖着、划着时，系统改的是这个格子的 [`translationX`](../view/translationx.md)、[`translationY`](../view/translationy.md)，在监听器里读它们，读到的是屏幕上的值。拖完、划完之后平移还原成 0。
- 用 [`new`](constructor.md) 创建时没给，是 `null`。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b', 'c'];
list.swipeDirections = ['left'];
list.addEventListener('itemswipemove', (e) => {
  if (e.view !== null) e.view.alpha = 1 - Math.min(Math.abs(e.dx) / 300, 0.7);
});
list.addEventListener('itemswipeend', (e) => {
  if (e.view !== null) e.view.alpha = 1;
});
```

**效果**：格子在 `createview` 里建好、列表放进页面后，往左划一项时，格子越划越淡，最淡到 30% 不透明；划完之后格子的不透明度恢复成 1，免得复用时还是淡的。

## 对应的 Android API

`ItemTouchHelper.Callback` 各个回调的参数 `viewHolder` 的 `itemView`。没有 `ViewHolder`：格子就是这个视图。

## 参见

- [`RecyclerViewItemEvent`](../recycler-view-item-event.md)
- [`id`](id.md)：那一项的 id
