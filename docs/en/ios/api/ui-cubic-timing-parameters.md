---
type: reference
native: UICubicTimingParameters
status: partial
---

# `UICubicTimingParameters`

**`UICubicTimingParameters`** represents a timing curve: one of the four built-in curves, or a cubic Bézier curve defined by two control points.

A timing curve decides how an animation distributes its progress over time: the horizontal axis is the elapsed fraction of the total duration, the vertical axis is the fraction of progress, and the curve goes from (0, 0) to (1, 1). Pass it to the [`UIViewPropertyAnimator`](ui-view-property-animator.md) constructor (`timingParameters`), or to [`continueAnimationWithTimingParameters()`](ui-view-property-animator/continueanimationwithtimingparameters.md).

Everything is given at creation; afterward, all properties are read-only.

**Inheritance**: `EventTarget` → `NSObject` → `UICubicTimingParameters`

## Constructor

[`UICubicTimingParameters()`](ui-cubic-timing-parameters/constructor.md)

Creates a timing curve from a curve name or from two control points.

## Instance properties

| Property | Description |
| --- | --- |
| [`animationCurve`](ui-cubic-timing-parameters/animationcurve.md) <small>read-only</small> | The name of the built-in curve |
| [`controlPoint1`](ui-cubic-timing-parameters/controlpoint1.md) <small>read-only</small> | The first control point |
| [`controlPoint2`](ui-cubic-timing-parameters/controlpoint2.md) <small>read-only</small> | The second control point |
| [`timingCurveType`](ui-cubic-timing-parameters/timingcurvetype.md) <small>read-only</small> | The kind of curve |
| [`cubicTimingParameters`](ui-cubic-timing-parameters/cubictimingparameters.md) <small>read-only</small> | The cubic part of this curve |
| [`springTimingParameters`](ui-cubic-timing-parameters/springtimingparameters.md) <small>read-only</small> | The spring part of this curve |

## Examples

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

**Effect**: The console prints `cubic`. The square fades quickly at first, then slows down.

## Corresponding iOS API

| ObjC | JS |
| --- | --- |
| `[[UICubicTimingParameters alloc] init]` | `new UICubicTimingParameters()` |
| `[[UICubicTimingParameters alloc] initWithAnimationCurve:UIViewAnimationCurveEaseIn]` | `new UICubicTimingParameters({ animationCurve: 'easeIn' })` |
| `[[UICubicTimingParameters alloc] initWithControlPoint1:p1 controlPoint2:p2]` | `new UICubicTimingParameters({ controlPoint1: p1, controlPoint2: p2 })` |

## See also

- [`UISpringTimingParameters`](ui-spring-timing-parameters.md): spring curves
- [`UIViewPropertyAnimator`](ui-view-property-animator.md): the animation that uses timing curves
