---
type: reference
native: UIViewPropertyAnimator.reversed
---

# `UIViewPropertyAnimator`：`isReversed` 属性

**`isReversed`** 属性决定动画往哪个方向走。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 倒着走，往起点的方向。走到起点时动画结束，[`finish`](finish-event.md) 的 `position` 是 `'start'`，视图回到动画开始前的值（实测） |
| `false` | 正着走，往终点的方向 |

- 可读，可写。
- 默认值是 `false`（实测）。
- 写入时按 `Boolean()` 转换。
- 它只由代码改，变的时候没有事件。
- 验收用例里是在暂停时改它，再调 [`startAnimation()`](startanimation.md) 或 [`continueAnimationWithTimingParameters()`](continueanimationwithtimingparameters.md)。动画走着时改它的效果**未在模拟器验证**。

### 写错时

系统拒绝这次写入时抛 [`DOMException`](../dom-exception.md)，`name` 是 `'InvalidStateError'`（如在 `isInterruptible = false` 的运行中动画上写它会抛此错，实测；其余状态**未在模拟器逐一验证**）。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.3, {
  animations() { box.alpha = 0.5; },
});
animator.addEventListener('finish', (e) => {
  console.log(e.position, box.alpha);
});
animator.startAnimation();
animator.pauseAnimation();
animator.isReversed = true;
animator.startAnimation();
```

**结果**：动画倒着回到起点，控制台输出 `start 1`。

## 对应的 iOS API

`UIViewAnimating.reversed`（ObjC 的 getter 是 `isReversed`）。

## 参见

- [`finishAnimationAtPosition()`](finishanimationatposition.md)：不走过去，直接跳到起点或终点
