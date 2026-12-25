---
type: reference
native: UIViewPropertyAnimator.timingParameters
---

# `UIViewPropertyAnimator`：`timingParameters` 属性

**`timingParameters`** 属性是动画创建时的速度曲线。

## 值

[`UICubicTimingParameters`](../ui-cubic-timing-parameters.md) 或 [`UISpringTimingParameters`](../ui-spring-timing-parameters.md)。

- 只读。
- 创建时用 `curve` 或控制点给的，读出来是 `UICubicTimingParameters`；用 `dampingRatio` 给的是 `UISpringTimingParameters`；什么都没给时是 `animationCurve` 为 `'easeInOut'` 的 `UICubicTimingParameters`（实测）。
- 用 `timingParameters` 给的，读出来的类和字段都和给进去的一样，比如弹簧的初速度（实测）。读出来的是一份拷贝，不是给进去的那个对象（实测）。
- 同一个动画每次读到同一个对象（实测）。
- [`continueAnimationWithTimingParameters()`](continueanimationwithtimingparameters.md) 换的曲线不反映在这里。

## 示例

```js
const animator = new UIViewPropertyAnimator(0.4, { curve: 'easeIn' });
const curve = animator.timingParameters;
if (curve instanceof UICubicTimingParameters) {
  console.log(curve.animationCurve);
}
```

**结果**：输出 `easeIn`。

## 对应的 iOS API

`UIViewPropertyAnimator.timingParameters`。ObjC 里它的类型是协议 `id<UITimingCurveProvider>`，这里是两个类之一，用 `instanceof` 区分。

## 参见

- [`UIViewPropertyAnimator()`](constructor.md)：创建时给出速度曲线
