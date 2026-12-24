---
type: reference
native: "-[UIViewPropertyAnimator pauseAnimation]"
---

# `UIViewPropertyAnimator`：`pauseAnimation()` 方法

**`pauseAnimation()`** 方法让动画停在当前进度上，之后可以拖动、反向，或者接着走。

## 语法

```
pauseAnimation()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

- 动画还没开始时，`animations` 在这次调用里执行，里面抛出的异常原样抛给调用方。
- 系统拒绝这次调用时（比如 [`isInterruptible`](isinterruptible.md) 是 `false` 正在运行中，实测）抛 [`DOMException`](../dom-exception.md)，`name` 是 `'InvalidStateError'`。

## 说明

- 调用之后 [`isRunning`](isrunning.md) 是 `false`，[`state`](state.md) 是 `'active'`（实测）。
- 动画还没开始时调它，动画进入 `'active'`，暂停在起点，存着的 `animations` 当场执行（实测）。这是「从一开始就由手指控制进度」的写法：建好之后马上暂停，再写 [`fractionComplete`](fractioncomplete.md)。
- 暂停之后用 [`startAnimation()`](startanimation.md) 或 [`continueAnimationWithTimingParameters()`](continueanimationwithtimingparameters.md) 接着走。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  animations() { box.alpha = 0; },
});
animator.pauseAnimation();
console.log(animator.state, animator.isRunning);
```

**结果**：输出 `active false`。

## 对应的 iOS API

`-[UIViewAnimating pauseAnimation]`。

## 参见

- [`fractionComplete`](fractioncomplete.md)：暂停之后拖动进度
- [`startAnimation()`](startanimation.md)：接着走
