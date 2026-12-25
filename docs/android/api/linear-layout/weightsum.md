---
type: reference
native: "android.widget.LinearLayout#setWeightSum"
---

# `LinearLayout`：`weightSum` 属性

**`weightSum`** 属性是权重的总份数：剩余空间按它分成几份，子视图的 [`layout.weight`](../view/layout.md#weight) 各占其中几份。`null` 时总份数就是各子视图的 `weight` 加起来。

## 值

一个大于 0 的数，或者 `null`。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时就能写，放进页面之后生效。
- 默认值：`null`，各子视图的 `weight` 加起来。
- 写的值照 `Number()` 转。`null` 和 `undefined` 都是回到 `null`。

写错时（值不变）：

- 转不成有限的数（`'abc'`、`NaN`）抛 `TypeError`：`weightSum: expected a finite number, got NaN`。
- 0 或负数抛 `RangeError`：`weightSum: 0 is not greater than 0`。

什么时候用：子视图的 `weight` 加起来不满总份数时，剩下的那几份空着。比如一行里只有一个子视图，要它占一行的四分之一：

- 不写 `weightSum`：总份数就是它自己的 1 份，它占满整行。
- 写 `weightSum = 4`：剩余空间分成 4 份，它占 1 份。实测：256 dp 宽的横排里，宽写 0、`weight` 写 1 的子视图排成 64 dp 宽。

## 示例

```js
const track = new LinearLayout();
track.weightSum = 100;
track.layout = { width: 'matchParent', height: 4 };
track.background = new ColorDrawable('#e0e0e0');
const fill = new View();
fill.layout = { width: 0, height: 'matchParent', weight: 30 };
fill.background = new ColorDrawable('#1e88e5');
track.addView(fill);
/** @param {number} percent */
function setProgress(percent) {
  fill.layout.weight = percent;
}
setProgress(65);
console.log(track.weightSum, fill.layout.weight);
```

**效果**：控制台输出 `100 65`。`track` 放进页面后是一条 4 dp 高的灰色进度条，左边 65% 是蓝色。调 `setProgress()` 改 `weight`，蓝色那段跟着变长变短。

## 对应的 Android API

`LinearLayout.setWeightSum(float)` 和 `getWeightSum()`。Java 用 0 或负数表示「按子视图的权重加起来」，这里写成 `null`；0 和负数抛 `RangeError`。

## 参见

- [`View`：`layout`](../view/layout.md#weight)：子视图的 `weight`
- [`orientation`](orientation.md)：按哪个方向分
