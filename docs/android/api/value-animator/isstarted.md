---
type: reference
native: "android.animation.ValueAnimator#isStarted"
---

# `ValueAnimator`：`isStarted` 属性

**`isStarted`** 只读属性表示动画是不是已经开始、还没结束。等 [`startDelay`](startdelay.md) 的期间也算开始了。

## 值

布尔值。

- 可读：是。每次读都是系统此刻的值。
- 可写：否。给它赋值抛 `TypeError`。
- 调完 [`start()`](../animator/start.md) 马上是 `true`，不用等 `start` 事件。
- 播完、被取消之后是 `false`。

## 示例

```js
const later = new ValueAnimator({ values: [0, 1], startDelay: 1000 });
later.start();
console.log(later.isStarted, later.isRunning);
```

**结果**：控制台输出 `true false`。

## 对应的 Android API

`ValueAnimator.isStarted()`。

## 参见

- [`isRunning`](isrunning.md)：等延迟时不算
