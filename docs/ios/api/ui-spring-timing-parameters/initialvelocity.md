---
type: reference
native: UISpringTimingParameters.initialVelocity
---

# `UISpringTimingParameters`：`initialVelocity` 属性

**`initialVelocity`** 属性是弹簧的初速度：动画一开始时视图已经有的速度。

## 值

[`CGVector`](../cg-vector.md)。单位是「每秒走完全程的几倍」：1 表示照这个速度，1 秒正好走完全程。`dx`、`dy` 是横、纵两个方向上的初速度。两个分量怎么作用到各个属性上来自 iOS 的文档定义。

- 只读。
- 默认值是 (0, 0)（实测）。
- 值是创建时给的（实测）。每次读得到一个新的 `CGVector`。

## 示例

手指松开时，接着手指的速度把卡片送到终点。`speed` 是手指离开时的速度（pt 每秒），`remaining` 是还剩的距离（pt）：

```js
const speed = 600;
const remaining = 200;
const spring = new UISpringTimingParameters({
  dampingRatio: 0.8,
  initialVelocity: new CGVector(0, speed / remaining),
});
console.log(String(spring.initialVelocity));
```

**结果**：输出 `CGVector(0, 3)`：每秒走完剩下的距离 3 次。

## 对应的 iOS API

`UISpringTimingParameters.initialVelocity`。

## 参见

- [`continueAnimationWithTimingParameters()`](../ui-view-property-animator/continueanimationwithtimingparameters.md)：松手后用它接着走
- [`UIPanGestureRecognizer`](../ui-pan-gesture-recognizer.md)：拖动手势，从它拿手指的速度
