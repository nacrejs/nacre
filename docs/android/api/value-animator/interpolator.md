---
type: reference
native: "android.animation.ValueAnimator#setInterpolator"
---

# `ValueAnimator`：`interpolator` 属性

**`interpolator`** 属性是动画的速度曲线：时间均匀地走，值按这条曲线变化，可以先慢后快、先快后慢、冲过头再回来。

## 值

一个[插值器](../base-interpolator.md)，或者 `null`。

- 可读：是。读回的是写进去的同一个对象。
- 可写：是。随时能写，animator 不需要放进页面。
- 默认值：`null`。
- `null`：Android 默认的曲线，先加速后减速，和 [`AccelerateDecelerateInterpolator`](../accelerate-decelerate-interpolator.md) 一样。
- 要匀速，写 `new LinearInterpolator()`。
- 同一个插值器可以同时给几个 animator 用。

### 写错时

不是插值器：抛 `TypeError`，值不变。普通对象报 `interpolator: expected a BaseInterpolator or null, got Object`；JS 的函数报 `interpolator: expected a BaseInterpolator or null, got Function`。速度曲线只能用 [`BaseInterpolator`](../base-interpolator.md) 的子类表达，自定义的曲线用 [`PathInterpolator`](../path-interpolator.md)。

## 示例

```js
const linear = new LinearInterpolator();
const move = new ValueAnimator({ values: [0, 100], duration: 300 });
move.interpolator = linear;
move.currentPlayTime = 150;
console.log(move.interpolator === linear, move.animatedValue);
```

**结果**：控制台输出 `true 50`。匀速时，一半的时间走一半的路。

## 对应的 Android API

`ValueAnimator.setInterpolator(TimeInterpolator)` 和 `getInterpolator()`。Java 的 `setInterpolator(null)` 是匀速；JS 里 `null` 是默认的先加速后减速，匀速写 `new LinearInterpolator()`。

## 参见

- [`BaseInterpolator`](../base-interpolator.md)：全部插值器
- [`animatedFraction`](animatedfraction.md)：经过曲线之后的进度
