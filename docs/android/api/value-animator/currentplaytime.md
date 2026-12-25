---
type: reference
native: "android.animation.ValueAnimator#setCurrentPlayTime"
---

# `ValueAnimator`：`currentPlayTime` 属性

**`currentPlayTime`** 属性是动画在一遍里播到了第几毫秒。写它让动画跳到那一刻。

## 值

数，0 或更大，单位是毫秒。

- 可读：是。读的是系统此刻的值，不算 [`startDelay`](startdelay.md)。
- 可写：是。写进去之后，[`animatedValue`](animatedvalue.md)、[`animatedFraction`](animatedfraction.md) 马上变成那一刻的值。
- 交给系统时四舍五入到整毫秒。
- 写成 [`duration`](duration.md) 时，`animatedValue` 是最后一个值。
- `ObjectAnimator` 写它时目标视图必须在页面上；写了之后，目标视图的属性也跳到那一刻的值。

### 写错时

- 负数：抛 `RangeError`：`currentPlayTime: expected a number not less than 0, got -1`。
- 不是有限的数：抛 `TypeError`，比如 `currentPlayTime: expected a finite number, got "x"`。
- `ObjectAnimator` 的目标视图是自由的：抛 `DOMException`（`InvalidStateError`）：`Failed to execute 'currentPlayTime': the view is not attached to an activity`。

## 示例

```js
const seek = new ValueAnimator({ values: [0, 100], duration: 300, interpolator: new LinearInterpolator() });
seek.currentPlayTime = 150;
console.log(seek.currentPlayTime, seek.animatedValue);
seek.currentPlayTime = 300;
console.log(seek.animatedValue);
```

**结果**：控制台先输出 `150 50`，再输出 `100`。

## 对应的 Android API

`ValueAnimator.setCurrentPlayTime(long)` 和 `getCurrentPlayTime()`。Java 的 `setCurrentFraction(f)` 写成 `currentPlayTime = duration × f`。

## 参见

- [`animatedValue`](animatedvalue.md)
- [`end()`](../animator/end.md)：直接跳到终点
