---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#findFirstCompletelyVisibleItemPosition"
---

# `LinearLayoutManager`：`firstCompletelyVisibleItemPosition` 属性

**`firstCompletelyVisibleItemPosition`** 只读属性是用着这个排列方式的列表上，整个露出来的第一项在 [`items`](../recycler-view/items.md) 里的下标。

## 值

整数，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它是页面值：这个排列方式没被列表用着，或者用着它的列表不在页面上时，是 `null`。
- 列表在页面上、但一项都没有排出来（比如 `items` 是空的）时，是 `null`。
- 每次读都问系统当前的值。列表滚了、排版变了，再读就是新的。
- 只露出一部分的项不算。和 [`firstVisibleItemPosition`](firstvisibleitemposition.md) 的差别在被列表的边切掉一部分的那一项。
- 横着排时，第一项指最靠起始一边的那一项。
- 列表刚放进页面、在最上面时是 `0`。`scrollToPosition(10)` 让第 10 项停在开头之后，它是 `10`。

它变了没有单独的事件。列表滚动、或者排版之后看得见的范围变了时，列表派发 [`scroll`](../recycler-view/scroll-event.md)，在那里读它。

## 示例

```js
const lm = new LinearLayoutManager();
const list = new RecyclerView();
list.layoutManager = lm;
list.addEventListener('scroll', () => {
  console.log(lm.firstCompletelyVisibleItemPosition);
});
console.log(lm.firstCompletelyVisibleItemPosition);
```

**效果**：控制台先输出 `null`：`list` 还没放进页面。`list` 放进页面、有了项之后，每次滚动输出整个露出来的第一项的下标。

## 对应的 Android API

`LinearLayoutManager.findFirstCompletelyVisibleItemPosition()`。Java 的方法改成只读属性；没有这样的项时 Java 返回 `RecyclerView.NO_POSITION`（-1），JS 里是 `null`。

## 参见

- [`firstVisibleItemPosition`](firstvisibleitemposition.md)、[`lastVisibleItemPosition`](lastvisibleitemposition.md)、[`lastCompletelyVisibleItemPosition`](lastcompletelyvisibleitemposition.md)：另外三个页面值
- [`viewAt()`](../recycler-view/viewat.md)：拿到第几项的格子
- [做一个列表](../../guides/lists.md)
