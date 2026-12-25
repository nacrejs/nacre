---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#findFirstCompletelyVisibleItemPositions"
---

# `StaggeredGridLayoutManager`：`firstCompletelyVisibleItemPositions` 属性

**`firstCompletelyVisibleItemPositions`** 只读属性是用着这个瀑布流的列表上，每一列整个露出来的第一项在 [`items`](../recycler-view/items.md) 里的下标。

## 值

数组，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它是页面值：这个瀑布流没被列表用着，或者用着它的列表不在页面上时，是 `null`。
- 列表在页面上时是一个数组，每一列一个元素，第 0 个是第一列。某一列没有这样的项时，那个元素是 `null`。
- 每次读都问系统当前的值，得到一个新的数组。列表滚了、排版变了，再读就是新的。

它变了没有单独的事件。列表滚动、或者排版之后看得见的范围变了时，列表派发 [`scroll`](../recycler-view/scroll-event.md)，在那里读它。要整个列表里最小或最大的那个下标，自己在数组里取。

## 示例

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2 });
const list = new RecyclerView();
list.layoutManager = lm;
list.addEventListener('scroll', () => {
  const positions = lm.firstCompletelyVisibleItemPositions;
  if (positions === null) return;
  const known = positions.filter((p) => p !== null);
  console.log(positions.join(','), known.length > 0 ? Math.min(...known) : null);
});
console.log(lm.firstCompletelyVisibleItemPositions);
```

**效果**：控制台先输出 `null`：`list` 还没放进页面。`list` 放进页面、有了项之后，每次滚动输出每一列整个露出来的第一项的下标，和其中最小的那个。

## 对应的 Android API

`StaggeredGridLayoutManager.findFirstCompletelyVisibleItemPositions(int[] into)`。不用传数组进去，读属性得到一个新的数组；数组里的 `RecyclerView.NO_POSITION`（-1）在 JS 里是 `null`。

## 参见

- [`firstVisibleItemPositions`](firstvisibleitempositions.md)、[`lastVisibleItemPositions`](lastvisibleitempositions.md)、[`lastCompletelyVisibleItemPositions`](lastcompletelyvisibleitempositions.md)：另外三个页面值
- [`LinearLayoutManager`：`firstCompletelyVisibleItemPosition`](../linear-layout-manager/firstcompletelyvisibleitemposition.md)：一列或一行的列表上对应的值
