---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#onBindViewHolder"
---

# `RecyclerView`：`bindview` 事件

**`bindview`** 事件在列表要把一项显示在一个格子里时派发。监听器按事件带的 `id` 把这一项的内容设到格子上。

## 语法

```
list.addEventListener('bindview', (event) => { })
```

## 事件对象

[`RecyclerViewBindEvent`](../recycler-view-bind-event.md)，除 `type`、`target` 外带四个字段，都是只读的：

**[`view`](../recycler-view-bind-event/view.md)**

要填的格子：之前某次 [`createview`](createview-event.md) 里建的视图。

**[`id`](../recycler-view-bind-event/id.md)**

要显示的那一项的 id，字符串或整数，和 [`items`](items.md) 里写的一样。

**[`position`](../recycler-view-bind-event/position.md)**

这一项在 `items` 里的下标，整数。

**[`viewType`](../recycler-view-bind-event/viewtype.md)**

这一项的种类，字符串。

- 不能取消：`cancelable` 是 `false`。

## 什么时候派发

- 当场派发：系统停下排版，等监听器执行完再接着排。
- 一个格子刚建出来时，紧接着派发一次。
- 格子滚出屏幕、又被拿来显示同一种的另一项时，再派发一次，`view` 是同一个格子，`id` 换成了新的那一项。所以监听器要把这一项要显示的每一样都设一遍。
- [`items`](items.md) 里新加的项显示出来时派发。挪了位置的项不派发：它原来的格子跟着挪过去。
- 调 [`rebindItems()`](rebinditems.md) 时，为那几项在它们现在的格子上再派发一次。
- `createview` 没有给视图的那种空的项，不派发。

格子上不要靠 `position` 显示「第几项」这类会随增删变化的东西：一项挪了位置，它的格子不重新派发 `bindview`，格子上写的还是旧的 `position`。要显示位置，挪动之后用 `rebindItems()` 重新填。

在监听器里可以写 `items`：系统等这一次排完再按新的内容更新。

## 示例

```js
/** @type {Map<string, { name: string, done: boolean }>} */
const todos = new Map([
  ['t1', { name: '买牛奶', done: false }],
  ['t2', { name: '交电费', done: true }],
]);

const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...todos.keys()];
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 48 };
  e.view = cell;
});
list.addEventListener('bindview', (e) => {
  const todo = todos.get(String(e.id));
  if (!(e.view instanceof TextView) || todo === undefined) return;
  e.view.text = todo.name;
  e.view.isStrikeThruText = todo.done;
});
```

**效果**：放进页面后显示两项，「交电费」带删除线。`isStrikeThruText` 每次都设：格子复用时，上一项留下的删除线会被清掉。

## 对应的 Android API

`RecyclerView.Adapter.onBindViewHolder(ViewHolder holder, int position)`。格子就是 `e.view`，不用从 `ViewHolder` 里取。事件直接带着这一项的 `id`，不用拿 `position` 去自己的数组里找。

## 参见

- [`createview`](createview-event.md)：建格子
- [`rebindItems()`](rebinditems.md)：内容变了，重新填
- [`RecyclerViewBindEvent`](../recycler-view-bind-event.md)
