---
type: reference
native: "android.animation.Animator#end"
---

# `Animator`：`end()` 方法

**`end()`** 方法让 animator 不再播放，直接跳到终点。

## 语法

```
end()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

`ValueAnimator` 不抛。`ObjectAnimator` 在目标视图未挂载到窗口时抛：

**`DOMException`**（`InvalidStateError`）

- 目标视图未挂载到窗口：`Failed to execute 'end' on 'ObjectAnimator': target View is not attached to a window`。

## 说明

- 值跳到 [`values`](../value-animator/values.md) 的最后一个值，`ObjectAnimator` 改的视图属性也跳到这个值。
- 派发 [`end`](end-event.md)。还没开始播放时调 `end()`，先派发 [`start`](start-event.md)，再派发 `end`。
- 不派发 [`cancel`](cancel-event.md)。
- 调完 `end()` 马上调 `start()`，第一次的 `end` 照样派发，第二次正常播放。

## 示例

```js
const bar = new ValueAnimator({ values: [0, 1], duration: 5000 });
bar.addEventListener('end', () => { console.log(bar.animatedValue); });
bar.start();
bar.end();
```

**结果**：控制台输出 `1`，不用等 5 秒。

## 对应的 Android API

`Animator.end()`。

## 参见

- [`cancel()`](cancel.md)：停在当前的值
- [`currentPlayTime`](../value-animator/currentplaytime.md)：跳到中间的某一刻
