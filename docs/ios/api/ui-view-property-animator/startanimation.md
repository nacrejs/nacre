---
type: reference
native: "-[UIViewPropertyAnimator startAnimation]"
---

# `UIViewPropertyAnimator`：`startAnimation()` 方法

**`startAnimation()`** 方法让动画开始，或者从暂停的地方接着走。

## 语法

```
startAnimation()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

- `animations` 里抛出的异常原样抛给调用方（实测）。这时动画照样开始了。
- 系统拒绝这次调用时抛 [`DOMException`](../dom-exception.md)，`name` 是 `'InvalidStateError'`，信息是 `startAnimation: the system refused (…)`，括号里是系统给的原因。

## 说明

- 动画还没开始时（[`state`](state.md) 是 `'inactive'`），存着的 `animations` 在这次调用里当场执行，按加的顺序（实测）。调用返回时属性已经读得回终点值（实测），屏幕上的变化在之后的 [`duration`](duration.md) 秒里发生。
- 调用之后 `state` 是 `'active'`，[`isRunning`](isrunning.md) 是 `true`（实测）。
- 暂停着时调它，从暂停的地方接着走，方向看 [`isReversed`](isreversed.md)（实测）。
- 动画播完后再调它，要先用 [`addAnimations()`](addanimations.md) 加新的函数，新函数在这次调用里执行（实测）。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.3, {
  animations() { box.alpha = 0.25; },
});
animator.startAnimation();
console.log(animator.state, box.alpha);
```

**结果**：输出 `active 0.25`，方块在 0.3 秒里变淡。

## 对应的 iOS API

`-[UIViewAnimating startAnimation]`。

## 参见

- [`startAnimationAfterDelay()`](startanimationafterdelay.md)
- [`pauseAnimation()`](pauseanimation.md)
