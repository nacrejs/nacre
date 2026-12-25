---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#getSwipeThreshold"
---

# `RecyclerView`：`swipeThreshold` 属性

**`swipeThreshold`** 属性表示一项要划出去多少，松手后才算划走。

## 值

数，0 到 1，是格子宽（或高）的比例。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`0.5`：划出去一半以上再松手，这一项被划走；不到一半松手，弹回来。
- 改小，划得少一点就会删掉；改大，要划得更远。
- 快速甩一下时，没划到这个比例也可能划走。

### 写错时

- 不是有限的数（`'x'`、`NaN`）：抛 `TypeError`，比如 `swipeThreshold: expected a finite number, got "x"`。
- 小于 0 或大于 1：抛 `RangeError`，比如 `swipeThreshold: expected a number between 0 and 1, got 1.5`。
- 抛了之后值不变。

## 示例

```js
const list = new RecyclerView();
list.swipeDirections = ['left'];
list.swipeThreshold = 0.3;
console.log(list.swipeThreshold);
```

**结果**：控制台输出 `0.3`。放进页面后，往左划出去三成以上松手，这一项就被划走。

## 对应的 Android API

`ItemTouchHelper.Callback.getSwipeThreshold(ViewHolder)`。Java 要继承 `Callback` 覆写它、可以每一项不同；JS 里是整个列表一个值。

## 参见

- [`moveThreshold`](movethreshold.md)：拖过多少才换位置
- [`swipeDirections`](swipedirections.md)
