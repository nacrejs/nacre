---
type: reference
native: UISpringTimingParameters
status: partial
---

# `UISpringTimingParameters`

**`UISpringTimingParameters`** 表示一条弹簧速度曲线：视图像挂在弹簧上一样到达终点，可以越过终点再回弹。

有三种描述弹簧的写法，选一种：阻尼比；质量、刚度和阻尼；时长和弹性。每种都可以再带一个初速度 [`initialVelocity`](ui-spring-timing-parameters/initialvelocity.md)，让动画一开始就有速度，比如接着手指松开时的速度走。把它交给 [`UIViewPropertyAnimator`](ui-view-property-animator.md) 的构造函数（`timingParameters`），或者 [`continueAnimationWithTimingParameters()`](ui-view-property-animator/continueanimationwithtimingparameters.md)。

创建时给定，之后所有属性只读。

**继承关系**：`EventTarget` → `NSObject` → `UISpringTimingParameters`

## 构造函数

[`UISpringTimingParameters()`](ui-spring-timing-parameters/constructor.md)

用阻尼比、物理参数或者时长和弹性创建一条弹簧曲线。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`initialVelocity`](ui-spring-timing-parameters/initialvelocity.md) <small>只读</small> | 初速度 |
| [`timingCurveType`](ui-spring-timing-parameters/timingcurvetype.md) <small>只读</small> | 曲线的种类，`'spring'` |
| [`cubicTimingParameters`](ui-spring-timing-parameters/cubictimingparameters.md) <small>只读</small> | 这条曲线里的三次曲线部分 |
| [`springTimingParameters`](ui-spring-timing-parameters/springtimingparameters.md) <small>只读</small> | 这条曲线里的弹簧部分 |

## 示例

```js
const card = new UIView();
const spring = new UISpringTimingParameters({ duration: 0.5, bounce: 0.2 });
const animator = new UIViewPropertyAnimator(0.5, {
  timingParameters: spring,
  animations() { card.transform = CGAffineTransform.identity; },
});
animator.startAnimation();
console.log(spring.timingCurveType);
```

**效果**：控制台输出 `spring`。卡片回到原位，越过一点再回来。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `[[UISpringTimingParameters alloc] init]` | `new UISpringTimingParameters()` |
| `[[UISpringTimingParameters alloc] initWithDampingRatio:0.7]` | `new UISpringTimingParameters({ dampingRatio: 0.7 })` |
| `[[UISpringTimingParameters alloc] initWithDampingRatio:0.7 initialVelocity:v]` | `new UISpringTimingParameters({ dampingRatio: 0.7, initialVelocity: v })` |
| `[[UISpringTimingParameters alloc] initWithMass:1 stiffness:100 damping:10 initialVelocity:v]` | `new UISpringTimingParameters({ mass: 1, stiffness: 100, damping: 10, initialVelocity: v })` |
| `[[UISpringTimingParameters alloc] initWithDuration:0.5 bounce:0.2 initialVelocity:v]` | `new UISpringTimingParameters({ duration: 0.5, bounce: 0.2, initialVelocity: v })` |

## 参见

- [`UICubicTimingParameters`](ui-cubic-timing-parameters.md)：系统曲线和三次贝塞尔曲线
- [`CGVector`](cg-vector.md)：初速度的类型
- [`CASpringAnimation`](ca-spring-animation.md)：图层上的弹簧动画
