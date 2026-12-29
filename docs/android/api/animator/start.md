---
type: reference
native: "android.animation.Animator#start"
---

# `Animator`：`start()` 方法

**`start()`** 方法让 animator 从头开始播放一次。

## 语法

```
start()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

`ValueAnimator` 不抛。`ObjectAnimator` 在目标视图未挂载到窗口时抛：

**`DOMException`**（`InvalidStateError`）

- 目标视图（[`target`](../object-animator/target.md)）未挂载到窗口：`Failed to execute 'start' on 'ObjectAnimator': target View is not attached to a window`。

抛了之后动画没有开始，`isStarted` 还是 `false`。

## 说明

- 先等 [`startDelay`](../value-animator/startdelay.md) 毫秒，再从 [`values`](../value-animator/values.md) 的第一个值播到最后一个值，用 [`duration`](../value-animator/duration.md) 毫秒。
- 调完 `start()`，[`isStarted`](../value-animator/isstarted.md) 马上是 `true`。`start` 事件稍后才派发，不在这一行里当场派发。
- 播完一次之后可以再调 `start()` 播第二次。两次之间改过的设置（`values`、`duration` 等）在下一次播放时生效。
- [`application.animatorDurationScale`](../application.md#实例属性) 是 0 时，动画一开始就结束，马上派发 `end`。

## 示例

```js
const counter = new ValueAnimator({ values: [0, 100], duration: 1000 });
counter.addEventListener('update', () => {
  console.log(counter.animatedValue);
});
counter.start();
```

**结果**：接下来的 1 秒里，控制台每一帧输出一个从 0 涨到 100 的数，最后一个是 `100`。

## 对应的 Android API

`Animator.start()`。

## 参见

- [`end()`](end.md)：不播，直接跳到终点
- [`cancel()`](cancel.md)：停在当前的值
- [`start`](start-event.md) 事件
