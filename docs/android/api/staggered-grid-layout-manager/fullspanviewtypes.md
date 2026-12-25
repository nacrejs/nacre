---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager.LayoutParams#setFullSpan"
---

# `StaggeredGridLayoutManager`：`fullSpanViewTypes` 属性

**`fullSpanViewTypes`** 属性列出横跨所有列的项的种类：`viewType`（见 [`items`](../recycler-view/items.md)）在这个数组里的项，占满整行，不放进某一列。

## 值

字符串数组。

- 可读：是。读回的是一个冻结的数组，是新的数组，不是写进去的那个。
- 可写：是。随时能写，整个数组一起换。收任何能迭代的对象，比如 `Set`；每个元素按 `String()` 转成字符串：`['header', 7]` 读回 `['header', '7']`。
- 默认值：`[]`，没有项横跨。
- 横跨的项占满整行，它后面的项接着在它下面分列排。
- 用着它的列表在页面上时，改了马上重新排。

在 Pixel 6（Android 17）上，两列、`fullSpanViewTypes: ['header']`：标题横跨两列，下面的项分两列排在标题下面。列表在页面上时改成 `[]`，标题只占一列；改回 `['header']`，标题又横跨两列。

### 写错时

不是能迭代的对象（`null`、字符串、数）：抛 `TypeError`，比如 `fullSpanViewTypes: expected an array, got "header"`。抛了之后值不变。

## 示例

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2 });
lm.fullSpanViewTypes = ['header', 'banner'];

const list = new RecyclerView();
list.layoutManager = lm;
list.items = [{ id: 'h', viewType: 'header' }, 'a', 'b', 'c', { id: 'ad', viewType: 'banner' }, 'd', 'e'];
console.log(lm.fullSpanViewTypes.join(','));
```

**结果**：控制台输出 `header,banner`。放进页面后，`h` 和 `ad` 各占满一整行，`a`、`b`、`c` 和 `d`、`e` 分两列排。

## 对应的 Android API

`StaggeredGridLayoutManager.LayoutParams.setFullSpan(boolean)`，Java 里设在每个格子的 `LayoutParams` 上。JS 里写在排列方式上，按 `viewType` 给。

## 参见

- [`items`](../recycler-view/items.md)：项的 `viewType` 写在哪
- [`GridLayoutManager`：`spanSizes`](../grid-layout-manager/spansizes.md)：网格里让一项占几格
