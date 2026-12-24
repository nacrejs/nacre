---
type: reference
native: "-[UIViewPropertyAnimator initWithDuration:timingParameters:]"
---

# `UIViewPropertyAnimator()` constructor

The **`UIViewPropertyAnimator()`** constructor creates an animation that hasn't started yet.

## Syntax

```
new UIViewPropertyAnimator(duration)
new UIViewPropertyAnimator(duration, { curve[, animations] })
new UIViewPropertyAnimator(duration, { controlPoint1, controlPoint2[, animations] })
new UIViewPropertyAnimator(duration, { dampingRatio[, animations] })
new UIViewPropertyAnimator(duration, { timingParameters[, animations] })
```

### Parameters

**`duration`**

The length of the animation, in seconds. Converted to a number (`Number()`).

There are four ways to give the timing curve; pick one. When none is given, it is `curve: 'easeInOut'`.

**`options.curve`**

One of the four built-in timing curves:

| Value | Effect |
| --- | --- |
| `'easeInOut'` | Slow at the start and end, fast in the middle |
| `'easeIn'` | Slow at the start, then speeds up |
| `'easeOut'` | Fast at the start, slows down at the end |
| `'linear'` | Constant speed throughout |

**`options.controlPoint1`**, **`options.controlPoint2`**

The two control points of a cubic Bézier timing curve, each a [`CGPoint`](../cg-point.md) or a plain object with all the fields. The curve goes from (0, 0) to (1, 1); the horizontal axis is the fraction of time, and the vertical axis is the fraction of progress. Both must be given together.

**`options.dampingRatio`**

The spring's damping ratio, from 0 to 1: 1 doesn't bounce, and smaller values bounce more. Giving it makes this a spring curve, with an initial velocity of 0.

**`options.timingParameters`**

A timing curve object: [`UICubicTimingParameters`](../ui-cubic-timing-parameters.md) or [`UISpringTimingParameters`](../ui-spring-timing-parameters.md). Use this way for a spring with an initial velocity.

**`options.animations`**

A function, optional. Change view properties inside it. Same as calling [`addAnimations()`](addanimations.md) after creating the animation: it is **stored, not run**, and only runs when the animation starts (measured).

### Return value

The new `UIViewPropertyAnimator`, with [`state`](state.md) `'inactive'` (measured).

### Exceptions

**`TypeError`**

| Situation | Error |
| --- | --- |
| `duration` doesn't convert to a finite number | `duration must be a finite number, got "abc"` |
| The timing curve is given more than one way | `UIViewPropertyAnimator: give the curve one way only, got curve and dampingRatio` |
| `curve` is unrecognized | `curve has no value "bounce"; expected one of: …`, followed by all the values |
| Only one control point is given | `UIViewPropertyAnimator: controlPoint1, controlPoint2 go together; controlPoint2 is missing` |
| A control point isn't a point | `controlPoint1 needs an object with all of: x, y` |
| `dampingRatio` doesn't convert to a finite number | `dampingRatio must be a finite number, got "x"` |
| `timingParameters` isn't a timing curve object | `timingParameters needs a UICubicTimingParameters or a UISpringTimingParameters, got an object` |
| `animations` isn't a function | `UIViewPropertyAnimator: animations must be a function` |

**`RangeError`**

- `duration` is negative: `duration must not be negative, got -1`.
- The system doesn't accept the value of `dampingRatio`: `dampingRatio: the system refused (…)`, with the reason the system gave in the parentheses (note: `-0.5` does not throw; which values are refused is **not verified in the simulator**).

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.5, {
  dampingRatio: 0.6,
  animations() { box.transform = CGAffineTransform.scale(1.5); },
});
console.log(animator.state, animator.duration);
animator.startAnimation();
```

**Effect**: The console prints `inactive 0.5`. Then the square grows to 1.5×, overshoots a little, and comes back. **How it looks on screen is not verified in the simulator.**

## Corresponding iOS API

| ObjC | JS |
| --- | --- |
| `initWithDuration:curve:animations:` | `new UIViewPropertyAnimator(d, { curve, animations })` |
| `initWithDuration:controlPoint1:controlPoint2:animations:` | `new UIViewPropertyAnimator(d, { controlPoint1, controlPoint2, animations })` |
| `initWithDuration:dampingRatio:animations:` | `new UIViewPropertyAnimator(d, { dampingRatio, animations })` |
| `initWithDuration:timingParameters:` | `new UIViewPropertyAnimator(d, { timingParameters })` |

The four initializers are a single constructor in JS; the timing curve is told apart by which option is given. `initWithDuration:timingParameters:` has no `animations` parameter, but here you can give one.

## See also

- [`runningPropertyAnimatorWithDuration()`](runningpropertyanimatorwithduration.md): starts right after it is created
- [`startAnimation()`](startanimation.md)
