---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.Adapter#onCreateViewHolder"
---

# `RecyclerView`：`createview` 事件

**`createview`** 事件在列表需要一个新格子时派发。监听器建一个视图，写进事件对象的 `view`，这个视图就成为列表的一个格子。

## 语法

```
list.addEventListener('createview', (event) => { })
```

## 事件对象

[`RecyclerViewCreateEvent`](../recycler-view-create-event.md)，除 `type`、`target` 外带两个字段：

**[`viewType`](../recycler-view-create-event/viewtype.md)**

字符串，要的是哪一种格子：是 [`items`](items.md) 里那一项的 `viewType`，只写 id 的项是 `'default'`。只读。

**[`view`](../recycler-view-create-event/view.md)**

格子。一开始是 `null`，监听器把建好的视图写进去。可写，写进去的必须是自由的视图：没有父视图，也不是页面的 `contentView`。

- 不能取消：`cancelable` 是 `false`。

## 什么时候派发

- 列表放在页面上、要显示一项，手上又没有闲着的同一种格子时派发。第一屏有几项，就先派发几次；之后滚动时大多复用已有的格子，只偶尔再要新的。
- 当场派发：系统停下排版，等监听器执行完再接着排。每建一个格子，系统紧接着为它派发一次 [`bindview`](bindview-event.md)，所以顺序是建一个、填一个、建一个、填一个。
- 监听器写进去的视图成为列表的格子：它的 [`parent`](../view/parent.md) 是列表，跟着列表放进页面、拿下来。列表一直拿着它，直到系统不再用它（见 [`RecyclerView`](../recycler-view.md#格子建填复用)）。
- 格子的宽、高、外边距写在它自己的 [`layout`](../view/layout.md) 上，在监听器里写或者之后写都可以。`layout` 里只有 `width`、`height`、`margin` 对格子起作用。竖着排的 `LinearLayoutManager` 里，没写宽高时格子的宽高都随内容。
- 监听器没有写 `view`，或者写了之后又把那个视图放进了别处：控制台输出一条警告，这一项是空的，不派发 `bindview`，`viewAt()` 读到 `null`。比如：

  ```
  [Nacre] createview: no view was given for view type "empty"; the item is left empty
  ```

- `view` 写了不是视图的值，抛 `TypeError`：`Failed to set the 'view' property on 'RecyclerViewCreateEvent': the value is not of type 'View'.`
- `view` 写了已经有父视图的视图（包括列表已有的格子），抛 `DOMException`，名字是 `HierarchyRequestError`：`Failed to set the 'view' property on 'RecyclerViewCreateEvent': the view already has a parent`。
- 列表换了一个页面时，已经建过的格子先拿来用，不够时才派发。

## 示例

```js
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [{ id: 'h1', viewType: 'header' }, 'a', 'b', { id: 'h2', viewType: 'header' }, 'c'];

list.addEventListener('createview', (e) => {
  const cell = new TextView();
  if (e.viewType === 'header') {
    cell.textSize = 13;
    cell.textColor = '#888888';
    cell.layout = { width: 'matchParent', height: 32 };
  } else {
    cell.textSize = 16;
    cell.layout = { width: 'matchParent', height: 56 };
  }
  e.view = cell;
});
list.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
```

**效果**：放进页面后，`h1`、`h2` 用 32 dp 高的灰色小字格子显示，`a`、`b`、`c` 用 56 dp 高的格子显示。两种格子各自复用，标题的格子不会拿来显示普通的项。

```js
/** @type {WeakMap<View, { title: TextView, price: TextView }>} */
const parts = new WeakMap();
const list = new RecyclerView();

list.addEventListener('createview', (e) => {
  const row = new LinearLayout();
  row.orientation = 'horizontal';
  row.layout = { width: 'matchParent', height: 64 };
  const title = new TextView();
  title.layout = { width: 0, weight: 1 };
  const price = new TextView();
  row.addView(title);
  row.addView(price);
  parts.set(row, { title, price });
  e.view = row;
});
list.addEventListener('bindview', (e) => {
  const p = e.view === null ? undefined : parts.get(e.view);
  if (p === undefined) return;
  p.title.text = '商品 ' + String(e.id);
  p.price.text = '¥ 99';
});
```

**效果**：每个格子是一行，左边是名字、右边是价格。子视图只在建格子时建一次，记在 `parts` 里；填格子时只改文字。

## 对应的 Android API

`RecyclerView.Adapter.onCreateViewHolder(ViewGroup parent, int viewType)`。不用返回 `ViewHolder`：把视图写进 `e.view`。`viewType` 是 `items` 里写的字符串，不是整数。不用调 `LayoutInflater`，也不用设 `LayoutParams`：格子的大小写在它的 `layout` 上。

## 参见

- [`bindview`](bindview-event.md)：把一项填进格子
- [`RecyclerViewCreateEvent`](../recycler-view-create-event.md)
- [做一个列表](../../guides/lists.md)
