---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#getMoveThreshold"
---

# `RecyclerView`：`moveThreshold` 属性

**`moveThreshold`** 属性表示拖着的一项要越过旁边那项多少，才和它换位置。

## 值

数，0 到 1，是格子高（或宽）的比例。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`0.5`：拖过旁边那项一半，就换位置，派发 [`itemmove`](itemmove-event.md)。
- 改小，稍微一拖就换；改大，要拖得更远。

### 写错时

- 不是有限的数（`'x'`、`NaN`）：抛 `TypeError`，比如 `moveThreshold: expected a finite number, got "x"`。
- 小于 0 或大于 1：抛 `RangeError`，比如 `moveThreshold: expected a number between 0 and 1, got -0.1`。
- 抛了之后值不变。

## 示例

```js
const list = new RecyclerView();
list.dragDirections = ['up', 'down'];
list.moveThreshold = 0.25;
console.log(list.moveThreshold);
```

**结果**：控制台输出 `0.25`。

## 对应的 Android API

`ItemTouchHelper.Callback.getMoveThreshold(ViewHolder)`。Java 要继承 `Callback` 覆写它、可以每一项不同；JS 里是整个列表一个值。

## 参见

- [`swipeThreshold`](swipethreshold.md)：划出去多少才算划走
- [`itemmove`](itemmove-event.md)
