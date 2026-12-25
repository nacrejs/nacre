---
type: reference
native: "androidx.recyclerview.widget.GridLayoutManager#setSpanSizeLookup"
---

# `GridLayoutManager`：`spanSizes` 属性

**`spanSizes`** 属性表示每种项在网格里占几格。键是项的 `viewType`（见 [`items`](../recycler-view/items.md)），值是格数。

## 值

一个对象，键是 `viewType`，值是 1 或更大的整数。

- 可读：是。读回的是一个冻结的对象，是新的对象，不是写进去的那个。没有再写时，每次读到同一个对象。
- 可写：是。随时能写，整个对象一起换。写进去之后再改原来的对象，属性不变。
- 默认值：`{}`。
- 值按 `Number()` 转换，小数向零取整：`'2'` 得到 2，`2.7` 得到 2。
- 没列出的 `viewType` 占一格。只写 id 的项 `viewType` 是 `'default'`，也可以写进来。
- 值比 [`spanCount`](spancount.md) 大时照样收下，排的时候按占满一行算。
- 一行剩下的格数放不下下一项时，下一项从新的一行开头。
- 用着它的列表在页面上时，改了马上重新排。

在 Pixel 6（Android 17）上，三格一行、`spanSizes: { header: 3 }`：标题占满一行，下面三格一行，下一个标题从新的一行开头。列表在页面上时改成 `{ header: 2 }`，标题占两格，第一个普通的项接在它右边；改成 `{ header: 9 }`，标题又占满一行。

### 写错时

抛异常，`spanSizes` 保持原来的值：

- 不是对象（`null`、字符串、数）：抛 `TypeError`，比如 `spanSizes: expected an object mapping view types to span sizes, got null`。
- 某个值不是有限的数：抛 `TypeError`，比如 `spanSizes.wide: expected a finite number, got "abc"`。
- 某个值取整之后小于 1：抛 `RangeError`，比如 `spanSizes.wide: expected an integer not less than 1, got 0`。

## 示例

```js
const grid = new GridLayoutManager({ spanCount: 3 });
grid.spanSizes = { header: 3, banner: 2 };

const list = new RecyclerView();
list.layoutManager = grid;
list.items = [
  { id: 'h1', viewType: 'header' },
  { id: 'ad', viewType: 'banner' },
  'a', 'b', 'c', 'd',
];
console.log(JSON.stringify(grid.spanSizes));
```

**结果**：控制台输出 `{"header":3,"banner":2}`。放进页面后，`h1` 占满第一行；`ad` 占第二行的两格，`a` 接在它右边；`b`、`c`、`d` 排成第三行。

## 对应的 Android API

`GridLayoutManager.setSpanSizeLookup(SpanSizeLookup)`，覆写 `SpanSizeLookup.getSpanSize(int position)`。JS 里不按位置一项一项地问，而是按 `viewType` 给一张表。Java 的 `getSpanSize()` 返回比 `spanCount` 大的数会出错，这里按占满一行排。

## 参见

- [`spanCount`](spancount.md)：每行几格
- [`items`](../recycler-view/items.md)：项的 `viewType` 写在哪
- [做一个列表](../../guides/lists.md)
