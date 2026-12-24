---
type: reference
native: UIViewPropertyAnimator.fractionComplete
---

# `UIViewPropertyAnimator`：`fractionComplete` 属性

**`fractionComplete`** 属性是动画的进度：0 是起点，1 是终点。动画暂停时写它，视图跳到这个进度。

## 值

数，0 到 1 的比例。

- 可读，可写。
- 默认值是 0（实测）。
- 动画走着时它每一帧都在变，没有事件通知。要逐帧读它，用 [`CADisplayLink`](../ca-display-link.md)。
- 暂停时写进去的值读得回来（实测）。[`scrubsLinearly`](scrubslinearly.md) 决定视图在这个进度上的样子按直线算还是按速度曲线算。
- 动画还没开始（[`state`](state.md) 是 `'inactive'`）时写它，`animations` 会在这次赋值里立即执行（实测；但在视图未参与当前屏渲染或未先 [`pauseAnimation()`](pauseanimation.md) 时，真机上 `state` 可能随即回到 `'inactive'` 且读到目标终值。要稳定停在某个进度拖动，先调 [`pauseAnimation()`](pauseanimation.md)）。
- 动画走着时直接写 `0.5` 不抛异常且可读回 `0.5`（实测）；动画过程中的画面渐变效果**未在模拟器单独验证**。

### 写错时

- 转不出有限的数：抛 `TypeError`：`fractionComplete must be a finite number, got "abc"`。
- 系统拒绝这次写入时：抛 [`DOMException`](../dom-exception.md)，`name` 是 `'InvalidStateError'`（注：在运行中的 `isInterruptible = false` 动画上直接写 `fractionComplete = 0.5` 实测不会抛错）。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  curve: 'linear',
  animations() { box.alpha = 0; },
});
animator.pauseAnimation();
animator.fractionComplete = 0.5;
console.log(animator.fractionComplete);
```

**效果**：控制台输出 `0.5`，方块停在半透明的样子。

跟着手指拖动进度的完整写法见指南[做一个能打断的动画](../../guides/interruptible-animations.md)。

## 对应的 iOS API

`UIViewAnimating.fractionComplete`。

## 参见

- [`pauseAnimation()`](pauseanimation.md)
- [`scrubsLinearly`](scrubslinearly.md)
- [`continueAnimationWithTimingParameters()`](continueanimationwithtimingparameters.md)：拖完之后接着播
