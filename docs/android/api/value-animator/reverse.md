---
type: reference
native: "android.animation.ValueAnimator#reverse"
---

# `ValueAnimator`：`reverse()` 方法

**`reverse()`** 方法让动画倒着播：从最后一个值播回第一个值。

## 语法

```
reverse()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

`ValueAnimator` 不抛。`ObjectAnimator` 在下面两种情况下抛：

**`DOMException`**（`InvalidStateError`）

- 目标视图是自由的，不在任何页面上：`Failed to execute 'reverse': the view is not attached to an activity`。

**`RangeError`**

- [`values`](../object-animator/values.md) 超出了目标属性的范围：比如 `reverse: expected a number between 0 and 1, got 2`。

## 说明

- 播完时 [`animatedValue`](animatedvalue.md) 是 [`values`](values.md) 的第一个值，派发 [`end`](../animator/end-event.md)。
- 正在播放时调用，从当前的位置掉头往回播。

## 示例

```js
const open = new ValueAnimator({ values: [0, 1], duration: 200 });
open.addEventListener('end', () => { console.log(open.animatedValue); });
open.reverse();
```

**结果**：大约 200 毫秒后控制台输出 `0`。

## 对应的 Android API

`ValueAnimator.reverse()`。

## 参见

- [`start()`](../animator/start.md)：正着播
- [`repeatMode`](repeatmode.md)：重复时来回播
