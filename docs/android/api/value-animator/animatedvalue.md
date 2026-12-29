---
type: reference
native: "android.animation.ValueAnimator#getAnimatedValue"
---

# `ValueAnimator`：`animatedValue` 属性

**`animatedValue`** 只读属性是动画当前的值：按播放到的时刻和速度曲线，从 [`values`](values.md) 里算出来的值。

## 值

数、字符串，或者 `null`。

- 可读：是。每次读都是系统此刻的值。
- 可写：否。给它赋值抛 `TypeError`。
- 数的动画读出数；颜色的动画在完全不透明时读出 `'#rrggbb'` 形式的小写颜色字符串，半透明时读出 `'rgba(r, g, b, alpha)'`。
- 还没有算出值时是 `null`。
- 播放中在 [`update`](../animator/update-event.md) 的监听器里读，拿到这一帧的值。
- 播完停在最后一个值；被 [`cancel()`](../animator/cancel.md) 取消时停在取消那一刻的值。
- 写 [`currentPlayTime`](currentplaytime.md) 跳到某一刻之后，读到那一刻的值。
- 值是按 32 位浮点数算的，可能和十进制的数差一点点，比如该是 0.3 时读到 0.30000001192092896。

## 示例

```js
const move = new ValueAnimator({ values: [0, 100], interpolator: new LinearInterpolator() });
move.currentPlayTime = 150;
console.log(move.animatedValue);
```

**结果**：控制台输出 `50`。默认时长 300 毫秒，匀速，150 毫秒时走了一半。

```js
const tint = new ValueAnimator({ values: ['#000000', '#ffffff'], interpolator: new LinearInterpolator() });
tint.currentPlayTime = 0;
console.log(tint.animatedValue);
```

**结果**：控制台输出 `#000000`。

## 对应的 Android API

`ValueAnimator.getAnimatedValue()`。Java 返回 `Object`，要自己转成 `Float` 或 `Integer`；JS 里数的动画是数，颜色的动画直接是颜色字符串，不是 ARGB 整数。

## 参见

- [`animatedFraction`](animatedfraction.md)：进度
- [`update`](../animator/update-event.md) 事件
