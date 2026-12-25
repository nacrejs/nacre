---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#setInitialPrefetchItemCount"
---

# `LinearLayoutManager`：`initialPrefetchItemCount` 属性

**`initialPrefetchItemCount`** 属性表示这个列表套在另一个列表的格子里时，外面的列表滚到它之前，提前为它准备几项。

## 值

整数，0 或更大。

- 可读：是。
- 可写：是。随时能写，读回的是取整之后的值。值按 `Number()` 转换，小数向零取整：`4.5` 得到 4。
- 默认值：`2`。
- 只对套在另一个列表里的列表有用，比如竖着的列表里每一格放一个横着的列表。

### 写错时

- 不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `initialPrefetchItemCount: expected a finite number, got "x"`。
- 取整之后是负数：抛 `RangeError`，比如 `initialPrefetchItemCount: expected an integer not less than 0, got -1`。
- 抛了之后值不变。

## 示例

```js
const inner = new LinearLayoutManager({ orientation: 'horizontal' });
inner.initialPrefetchItemCount = 4;
console.log(inner.initialPrefetchItemCount);
```

**结果**：控制台输出 `4`。

## 对应的 Android API

`LinearLayoutManager.setInitialPrefetchItemCount(int)` 和 `getInitialPrefetchItemCount()`。

## 参见

- [做一个列表](../../guides/lists.md)
