---
type: reference
native: "-[UIViewPropertyAnimator continueAnimationWithTimingParameters:durationFactor:]"
---

# `UIViewPropertyAnimator`：`continueAnimationWithTimingParameters()` 方法

**`continueAnimationWithTimingParameters()`** 方法让暂停的动画从当前位置接着走，可以换一条速度曲线、换一个剩余时长。

## 语法

```
continueAnimationWithTimingParameters(parameters, { durationFactor })
```

### 参数

**`parameters`**

接下来用的速度曲线：[`UICubicTimingParameters`](../ui-cubic-timing-parameters.md)、[`UISpringTimingParameters`](../ui-spring-timing-parameters.md)，或者 `null`。`null` 是沿用原来的曲线。

**`options.durationFactor`**

必填，剩下的部分用多长时间走完，按 [`duration`](duration.md) 的倍数算：剩余时长是 `durationFactor × duration` 秒。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

| 情况 | 报错 |
| --- | --- |
| `parameters` 不是速度曲线对象也不是 `null` | `continueAnimationWithTimingParameters needs a UICubicTimingParameters, a UISpringTimingParameters or null, got an object` |
| 没给 `durationFactor` | `continueAnimationWithTimingParameters: durationFactor is required` |
| `durationFactor` 转不出有限的数 | `durationFactor must be a finite number, got "x"` |

**`RangeError`**

`durationFactor` 是负数：`durationFactor must not be negative, got -1`（实测）。

**`DOMException`**

系统拒绝这次调用时，`name` 是 `'InvalidStateError'`，信息是 `continueAnimationWithTimingParameters: the system refused (…)`（如动画尚未开始处于 `'inactive'` 状态时调用会抛此错误，实测；其余被拒绝的情况**未在模拟器逐一验证**）。

## 说明

- 调用之后 [`isRunning`](isrunning.md) 是 `true`（实测）。
- 往哪个方向走看 [`isReversed`](isreversed.md)。验收用例里暂停在 0.5、设成反向、用弹簧接着走，最后回到起点，[`finish`](finish-event.md) 的 `position` 是 `'start'`，属性回到原来的值（实测）。
- 典型用法是松手的那一刻：手指拖动时一直暂停着改 [`fractionComplete`](fractioncomplete.md)，松手后用一个带初速度的弹簧接着走，动画的速度和手指离开时一致。初速度怎么算见 [`initialVelocity`](../ui-spring-timing-parameters/initialvelocity.md)。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  curve: 'linear',
  animations() { box.alpha = 0; },
});
animator.addEventListener('finish', (e) => {
  console.log(e.position, box.alpha);
});
animator.pauseAnimation();
animator.fractionComplete = 0.5;
animator.isReversed = true;
animator.continueAnimationWithTimingParameters(
  new UISpringTimingParameters({ dampingRatio: 1 }),
  { durationFactor: 0.3 },
);
```

**结果**：方块用 0.3 秒回到不透明，之后输出 `start 1`。

## 对应的 iOS API

`-[UIViewImplicitlyAnimating continueAnimationWithTimingParameters:durationFactor:]`。

## 参见

- [`pauseAnimation()`](pauseanimation.md)
- [做一个能打断的动画](../../guides/interruptible-animations.md)
