---
type: reference
native: "-[UIViewPropertyAnimator stopAnimation:]"
---

# `UIViewPropertyAnimator`：`stopAnimation()` 方法

**`stopAnimation()`** 方法让动画在当前位置停下。

## 语法

```
stopAnimation(withoutFinishing)
```

### 参数

**`withoutFinishing`**

布尔，按 `Boolean()` 转换。

| 取值 | 效果 |
| --- | --- |
| `true` | 直接结束：[`state`](state.md) 马上变成 `'inactive'`，**不派发 [`finish`](finish-event.md)**（实测）。视图停在屏幕上此刻的样子 |
| `false` | 停下等着：`state` 变成 `'stopped'`（实测）。接着必须调 [`finishAnimationAtPosition()`](finishanimationatposition.md) 决定视图停在哪，那时派发 `finish` |

### 返回值

无（`undefined`）。

### 异常

系统拒绝这次调用时抛 [`DOMException`](../dom-exception.md)，`name` 是 `'InvalidStateError'`，信息是 `stopAnimation: the system refused (…)`，括号里是系统给的原因。

## 说明

要在动画结束时做的事，如果也要在中途停下时做，用 `stopAnimation(false)` 加 `finishAnimationAtPosition()`，这样总会收到 `finish`。`stopAnimation(true)` 适合「这段动画作废，什么都不用做」的情况。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  animations() { box.alpha = 0; },
});
animator.startAnimation();
animator.stopAnimation(true);
console.log(animator.state, animator.isRunning);
```

**结果**：输出 `inactive false`，不派发 `finish`。

## 对应的 iOS API

`-[UIViewAnimating stopAnimation:]`。

## 参见

- [`finishAnimationAtPosition()`](finishanimationatposition.md)
- [三个阶段](../ui-view-property-animator.md#三个阶段)
