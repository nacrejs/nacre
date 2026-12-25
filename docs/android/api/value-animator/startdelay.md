---
type: reference
native: "android.animation.ValueAnimator#setStartDelay"
---

# `ValueAnimator`：`startDelay` 属性

**`startDelay`** 属性是调 [`start()`](../animator/start.md) 之后等多久才开始播放，单位是毫秒。

## 值

数，0 或更大。

- 可读：是。读回的是写进去的数。
- 可写：是。随时能写，animator 不需要放进页面。
- 默认值：`0`。
- 等待的期间 [`isStarted`](isstarted.md) 是 `true`，[`isRunning`](isrunning.md) 是 `false`。
- [`currentPlayTime`](currentplaytime.md) 不算这段等待。
- 交给系统时四舍五入到整毫秒，读回的还是写进去的数。

### 写错时

- 负数：抛 `RangeError`：`startDelay: expected a number not less than 0, got -5`。
- 不是有限的数：抛 `TypeError`，比如 `startDelay: expected a finite number, got "x"`。
- 抛了之后值不变。

## 示例

```js
const later = new ValueAnimator({ values: [0, 1], startDelay: 500 });
later.start();
console.log(later.isStarted, later.isRunning);
```

**结果**：控制台输出 `true false`：已经开始了，还在等那 500 毫秒。

## 对应的 Android API

`ValueAnimator.setStartDelay(long)` 和 `getStartDelay()`。

## 参见

- [`duration`](duration.md)
- [`View.animate()`](../view/animate.md) 的 `delay`
