---
type: reference
native: UICubicTimingParameters
status: partial
---

# `UICubicTimingParameters`

**`UICubicTimingParameters`** 表示一条速度曲线：系统自带的四条之一，或者用两个控制点定义的三次贝塞尔曲线。

速度曲线决定动画在时间里怎么分配进度：横轴是经过的时间占总时长的比例，纵轴是进度的比例，曲线从 (0, 0) 到 (1, 1)。把它交给 [`UIViewPropertyAnimator`](ui-view-property-animator.md) 的构造函数（`timingParameters`），或者 [`continueAnimationWithTimingParameters()`](ui-view-property-animator/continueanimationwithtimingparameters.md)。

创建时给定，之后所有属性只读。

**继承关系**：`EventTarget` → `NSObject` → `UICubicTimingParameters`

## 构造函数

[`UICubicTimingParameters()`](ui-cubic-timing-parameters/constructor.md)

用曲线名或两个控制点创建一条速度曲线。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`animationCurve`](ui-cubic-timing-parameters/animationcurve.md) <small>只读</small> | 系统自带的曲线名 |
| [`controlPoint1`](ui-cubic-timing-parameters/controlpoint1.md) <small>只读</small> | 第一个控制点 |
| [`controlPoint2`](ui-cubic-timing-parameters/controlpoint2.md) <small>只读</small> | 第二个控制点 |
| [`timingCurveType`](ui-cubic-timing-parameters/timingcurvetype.md) <small>只读</small> | 曲线的种类 |
| [`cubicTimingParameters`](ui-cubic-timing-parameters/cubictimingparameters.md) <small>只读</small> | 这条曲线里的三次曲线部分 |
| [`springTimingParameters`](ui-cubic-timing-parameters/springtimingparameters.md) <small>只读</small> | 这条曲线里的弹簧部分 |

## 示例

```js
const box = new UIView();
const curve = new UICubicTimingParameters({
  controlPoint1: { x: 0.2, y: 0.8 },
  controlPoint2: { x: 0.4, y: 1 },
});
const animator = new UIViewPropertyAnimator(0.5, {
  timingParameters: curve,
  animations() { box.alpha = 0; },
});
animator.startAnimation();
console.log(curve.timingCurveType);
```

**效果**：控制台输出 `cubic`。方块一开始很快变淡，之后放慢。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `[[UICubicTimingParameters alloc] init]` | `new UICubicTimingParameters()` |
| `[[UICubicTimingParameters alloc] initWithAnimationCurve:UIViewAnimationCurveEaseIn]` | `new UICubicTimingParameters({ animationCurve: 'easeIn' })` |
| `[[UICubicTimingParameters alloc] initWithControlPoint1:p1 controlPoint2:p2]` | `new UICubicTimingParameters({ controlPoint1: p1, controlPoint2: p2 })` |

## 参见

- [`UISpringTimingParameters`](ui-spring-timing-parameters.md)：弹簧曲线
- [`UIViewPropertyAnimator`](ui-view-property-animator.md)：用速度曲线的动画
