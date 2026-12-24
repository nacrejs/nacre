---
type: reference
native: UIViewPropertyAnimator.fractionComplete
---

# `UIViewPropertyAnimator`: `fractionComplete` property

The **`fractionComplete`** property is the animation's progress: 0 is the start, and 1 is the end. Writing it while the animation is paused jumps the views to that progress.

## Value

A number, a ratio from 0 to 1.

- Readable and writable.
- Defaults to 0 (measured).
- While the animation is moving, it changes every frame, with no event. To read it every frame, use [`CADisplayLink`](../ca-display-link.md).
- A value written while paused reads back (measured). [`scrubsLinearly`](scrubslinearly.md) determines whether the views' appearance at that progress is computed along a straight line or along the timing curve.
- Writing it before the animation has started ([`state`](state.md) is `'inactive'`) runs `animations` immediately during that assignment (measured; however, without calling [`pauseAnimation()`](pauseanimation.md) first—or when the animated view is offscreen on a real device—`state` may fall back to `'inactive'` and read the final target value. Call [`pauseAnimation()`](pauseanimation.md) first for reliable scrubbing).
- Writing `0.5` while the animation is running does not throw and reads back `0.5` (measured); the on-screen scrub effect while running is **not separately verified in the simulator**.

### Invalid values

- It doesn't convert to a finite number: throws `TypeError`: `fractionComplete must be a finite number, got "abc"`.
- When the system refuses a write, it throws a [`DOMException`](../dom-exception.md) whose `name` is `'InvalidStateError'` (note: measured on a running animator with `isInterruptible = false`, writing `fractionComplete = 0.5` does not throw).

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  curve: 'linear',
  animations() { box.alpha = 0; },
});
animator.pauseAnimation();
animator.fractionComplete = 0.5;
console.log(animator.fractionComplete);
```

**Effect**: The console prints `0.5`, and the square stops half transparent.

For the complete code to scrub the progress with a finger, see the guide [Making an interruptible animation](../../guides/interruptible-animations.md).

## Corresponding iOS API

`UIViewAnimating.fractionComplete`.

## See also

- [`pauseAnimation()`](pauseanimation.md)
- [`scrubsLinearly`](scrubslinearly.md)
- [`continueAnimationWithTimingParameters()`](continueanimationwithtimingparameters.md): continues playing after scrubbing
