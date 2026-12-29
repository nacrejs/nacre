---
type: reference
native: "android.animation.ValueAnimator#setInterpolator"
---

# `ValueAnimator`: `interpolator` property

The **`interpolator`** property is the animation's speed curve: time runs evenly, and the value changes along this curve, which can be slow then fast, fast then slow, or overshoot and come back.

## Value

An [interpolator](../base-interpolator.md), or `null`.

- Readable: yes. What you read back is the same object you wrote.
- Writable: yes. It can be written at any time, and the animator doesn't need to be in an activity.
- Default: `null`.
- `null`: Android's default curve, accelerate then decelerate, the same as [`AccelerateDecelerateInterpolator`](../accelerate-decelerate-interpolator.md).
- For a constant speed, write `new LinearInterpolator()`.
- The same interpolator can be used by several animators at once.

### Invalid values

Not an interpolator: throws `TypeError`, and the value doesn't change. A plain object reports `interpolator: expected a BaseInterpolator or null, got Object`; a JS function reports `interpolator: expected a BaseInterpolator or null, got Function`. A speed curve can only be expressed with a subclass of [`BaseInterpolator`](../base-interpolator.md); for a custom curve use [`PathInterpolator`](../path-interpolator.md).

## Examples

```js
const linear = new LinearInterpolator();
const move = new ValueAnimator({ values: [0, 100], duration: 300 });
move.interpolator = linear;
move.currentPlayTime = 150;
console.log(move.interpolator === linear, move.animatedValue);
```

**Result**: The console prints `true 50`. At a constant speed, half the time covers half the distance.

## Corresponding Android API

`ValueAnimator.setInterpolator(TimeInterpolator)` and `getInterpolator()`. In Java, `setInterpolator(null)` means a constant speed; in JS, `null` is the default accelerate-then-decelerate, and for a constant speed you write `new LinearInterpolator()`.

## See also

- [`BaseInterpolator`](../base-interpolator.md): all the interpolators
- [`animatedFraction`](animatedfraction.md): the progress after the curve
