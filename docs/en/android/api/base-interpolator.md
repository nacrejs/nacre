---
type: reference
native: android.view.animation.BaseInterpolator
status: partial
---

# `BaseInterpolator`

**`BaseInterpolator`** is the base class of interpolators. An interpolator is the speed curve of an animation: it converts the progress of time into the progress of the value. The progress of time goes evenly from 0 to 1, while the progress of the value follows the curve: it can start slow and end fast, start fast and end slow, or overshoot and come back.

Interpolators are used in three places: the [`interpolator`](value-animator/interpolator.md) property of [`ValueAnimator`](value-animator.md) and [`ObjectAnimator`](object-animator.md), and the `interpolator` option of [`view.animate()`](view.md#instance-methods). When none is given in these three places (`null` is written), Android's default curve is used: accelerate first, then decelerate.

An interpolator can't be changed once it is created, and it has no readable properties: to change a parameter, create a new one. The same interpolator can be used by several animations at once. An interpolator is unrelated to an activity and can be used as soon as it is created.

**Inheritance**: `BaseInterpolator`

## Constructor

It can't be created with `new`. `new BaseInterpolator()` throws `TypeError`:

```
Illegal constructor: BaseInterpolator is abstract and cannot be constructed; use LinearInterpolator, PathInterpolator or another interpolator
```

Create one of the subclasses below:

| Class | Curve |
| --- | --- |
| [`LinearInterpolator`](linear-interpolator.md) | Constant speed |
| [`AccelerateInterpolator`](accelerate-interpolator.md) | Faster and faster |
| [`DecelerateInterpolator`](decelerate-interpolator.md) | Slower and slower |
| [`AccelerateDecelerateInterpolator`](accelerate-decelerate-interpolator.md) | Accelerates first, then decelerates |
| [`AnticipateInterpolator`](anticipate-interpolator.md) | Pulls back a little first, then moves forward |
| [`OvershootInterpolator`](overshoot-interpolator.md) | Overshoots the end, then comes back |
| [`AnticipateOvershootInterpolator`](anticipate-overshoot-interpolator.md) | Pulls back first, overshoots the end, then comes back |
| [`BounceInterpolator`](bounce-interpolator.md) | Bounces a few times at the end |
| [`CycleInterpolator`](cycle-interpolator.md) | Swings back and forth like a sine wave |
| [`PathInterpolator`](path-interpolator.md) | Follows a cubic Bézier curve, the same as CSS `cubic-bezier()` |

## Instance methods

| Method | Description |
| --- | --- |
| [`getInterpolation()`](base-interpolator/getinterpolation.md) | Given the progress of time, computes the progress of the value |

## Subclassing interpolators

A JS class can extend these subclasses, for example `class Ease extends LinearInterpolator {}`, and `new Ease()` behaves like `LinearInterpolator`. Inheritance exists only at the JS level: overriding `getInterpolation()` in a subclass only affects the result when JS calls it itself; the animation's curve doesn't change. For a custom curve, use [`PathInterpolator`](path-interpolator.md). A class that extends `BaseInterpolator` directly can't be created with `new` either. See [Native classes](native-classes.md#subclassing-and-custom-data).

## Examples

```js
const curves = {
  linear: new LinearInterpolator(),
  accelerate: new AccelerateInterpolator(),
  decelerate: new DecelerateInterpolator(),
};
for (const [name, curve] of Object.entries(curves)) {
  console.log(name, curve.getInterpolation(0.5));
}
```

**Result**: The console prints `linear 0.5`, `accelerate 0.25`, `decelerate 0.75` in turn. When half the time has passed, the constant-speed one has gone half the way, the faster-and-faster one only a quarter, and the slower-and-slower one three quarters.

## Corresponding Android API

`android.view.animation.BaseInterpolator`, which implements `TimeInterpolator`. The `interpolator` of an animation accepts only instances of the classes listed here, not functions. Optional constructor parameters are written as an options object: Java's `new AccelerateInterpolator(2f)` is written `new AccelerateInterpolator({ factor: 2 })`.

## See also

- [`interpolator` of `ValueAnimator`](value-animator/interpolator.md)
- [`View.animate()`](view.md#instance-methods)
- [Making views move](../guides/animation.md#changing-the-speed-curve)
