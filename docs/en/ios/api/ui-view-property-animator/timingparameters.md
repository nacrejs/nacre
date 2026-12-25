---
type: reference
native: UIViewPropertyAnimator.timingParameters
---

# `UIViewPropertyAnimator`: `timingParameters` property

The **`timingParameters`** property is the timing curve the animation was created with.

## Value

A [`UICubicTimingParameters`](../ui-cubic-timing-parameters.md) or a [`UISpringTimingParameters`](../ui-spring-timing-parameters.md).

- Read-only.
- When it was created with `curve` or control points, it reads as a `UICubicTimingParameters`; with `dampingRatio`, it is a `UISpringTimingParameters`; when nothing was given, it is a `UICubicTimingParameters` whose `animationCurve` is `'easeInOut'` (measured).
- When it was created with `timingParameters`, the class and fields read back the same as what was given, for example a spring's initial velocity (measured). What reads back is a copy, not the object that was given (measured).
- Each read on the same animation returns the same object (measured).
- A curve switched to with [`continueAnimationWithTimingParameters()`](continueanimationwithtimingparameters.md) isn't reflected here.

## Examples

```js
const animator = new UIViewPropertyAnimator(0.4, { curve: 'easeIn' });
const curve = animator.timingParameters;
if (curve instanceof UICubicTimingParameters) {
  console.log(curve.animationCurve);
}
```

**Result**: Prints `easeIn`.

## Corresponding iOS API

`UIViewPropertyAnimator.timingParameters`. In ObjC its type is the protocol `id<UITimingCurveProvider>`; here it is one of two classes, told apart with `instanceof`.

## See also

- [`UIViewPropertyAnimator()`](constructor.md): the timing curve is given at creation
