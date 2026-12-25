---
type: reference
native: UISpringTimingParameters
status: partial
---

# `UISpringTimingParameters`

**`UISpringTimingParameters`** represents a spring timing curve: views reach the end as if attached to a spring, and can overshoot and bounce back.

There are three ways to describe the spring; pick one: a damping ratio; mass, stiffness, and damping; or a duration and bounce. Each can also take an initial velocity, [`initialVelocity`](ui-spring-timing-parameters/initialvelocity.md), so the animation already has speed when it starts, for example to carry on at the speed of a finger that just lifted. Pass it to the [`UIViewPropertyAnimator`](ui-view-property-animator.md) constructor (`timingParameters`), or to [`continueAnimationWithTimingParameters()`](ui-view-property-animator/continueanimationwithtimingparameters.md).

Everything is given at creation; afterward, all properties are read-only.

**Inheritance**: `EventTarget` → `NSObject` → `UISpringTimingParameters`

## Constructor

[`UISpringTimingParameters()`](ui-spring-timing-parameters/constructor.md)

Creates a spring curve from a damping ratio, from physical parameters, or from a duration and bounce.

## Instance properties

| Property | Description |
| --- | --- |
| [`initialVelocity`](ui-spring-timing-parameters/initialvelocity.md) <small>read-only</small> | The initial velocity |
| [`timingCurveType`](ui-spring-timing-parameters/timingcurvetype.md) <small>read-only</small> | The kind of curve, `'spring'` |
| [`cubicTimingParameters`](ui-spring-timing-parameters/cubictimingparameters.md) <small>read-only</small> | The cubic part of this curve |
| [`springTimingParameters`](ui-spring-timing-parameters/springtimingparameters.md) <small>read-only</small> | The spring part of this curve |

## Examples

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

**Effect**: The console prints `spring`. The card returns to its original place, overshoots a little, and comes back.

## Corresponding iOS API

| ObjC | JS |
| --- | --- |
| `[[UISpringTimingParameters alloc] init]` | `new UISpringTimingParameters()` |
| `[[UISpringTimingParameters alloc] initWithDampingRatio:0.7]` | `new UISpringTimingParameters({ dampingRatio: 0.7 })` |
| `[[UISpringTimingParameters alloc] initWithDampingRatio:0.7 initialVelocity:v]` | `new UISpringTimingParameters({ dampingRatio: 0.7, initialVelocity: v })` |
| `[[UISpringTimingParameters alloc] initWithMass:1 stiffness:100 damping:10 initialVelocity:v]` | `new UISpringTimingParameters({ mass: 1, stiffness: 100, damping: 10, initialVelocity: v })` |
| `[[UISpringTimingParameters alloc] initWithDuration:0.5 bounce:0.2 initialVelocity:v]` | `new UISpringTimingParameters({ duration: 0.5, bounce: 0.2, initialVelocity: v })` |

## See also

- [`UICubicTimingParameters`](ui-cubic-timing-parameters.md): built-in curves and cubic Bézier curves
- [`CGVector`](cg-vector.md): the type of the initial velocity
- [`CASpringAnimation`](ca-spring-animation.md): spring animations on layers
