---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#setSpanCount"
---

# `StaggeredGridLayoutManager`：`spanCount` 属性

**`spanCount`** 属性是瀑布流分几列。横着排时是分几行。

## 值

整数，1 或更大。

- 可读：是。
- 可写：是。随时能写，读回的是取整之后的值。值按 `Number()` 转换，小数向零取整。
- 默认值：没有。构造时必须给。
- 每一项放进当时最短的那一列。列表没有左右内边距、格子的宽写成 `'matchParent'` 时，每列是列表宽度除以 `spanCount`。在 Pixel 6（Android 17）上，`spanCount` 是 2 时每列是列表宽度的一半，第 0、1 项各在一列的最上面。
- 用着它的列表在页面上时，改了马上重新排。

### 写错时

- 不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `spanCount: expected a finite number, got "x"`。
- 取整之后小于 1：抛 `RangeError`，比如 `spanCount: expected an integer not less than 1, got 0`。
- 抛了之后值不变。

## 示例

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2 });
lm.spanCount = 3;
console.log(lm.spanCount);
```

**结果**：控制台输出 `3`。

## 对应的 Android API

`StaggeredGridLayoutManager.setSpanCount(int)` 和 `getSpanCount()`。

## 参见

- [`fullSpanViewTypes`](fullspanviewtypes.md)：哪几种项横跨所有列
