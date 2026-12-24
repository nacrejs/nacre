---
type: reference
native: UIViewPropertyAnimator.reversed
---

# `UIViewPropertyAnimator`: `isReversed` property

The **`isReversed`** property determines which direction the animation plays.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | Plays backward, toward the start. When it reaches the start, the animation ends, the `position` of [`finish`](finish-event.md) is `'start'`, and the views return to their values before the animation began (measured) |
| `false` | Plays forward, toward the end |

- Readable and writable.
- Defaults to `false` (measured).
- Converted with `Boolean()` on write.
- No event fires when it changes: only code changes it.
- The acceptance tests change it while paused, then call [`startAnimation()`](startanimation.md) or [`continueAnimationWithTimingParameters()`](continueanimationwithtimingparameters.md). The effect of changing it while the animation is moving is **not verified in the simulator**.

### Invalid values

When the system refuses the write, it throws a [`DOMException`](../dom-exception.md) whose `name` is `'InvalidStateError'` (for example, writing it on a running animator with `isInterruptible = false` throws this error, measured; other refused states are **not individually verified in the simulator**).

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.3, {
  animations() { box.alpha = 0.5; },
});
animator.addEventListener('finish', (e) => {
  console.log(e.position, box.alpha);
});
animator.startAnimation();
animator.pauseAnimation();
animator.isReversed = true;
animator.startAnimation();
```

**Result**: The animation plays backward to the start, and the console prints `start 1`.

## Corresponding iOS API

`UIViewAnimating.reversed` (the ObjC getter is `isReversed`).

## See also

- [`finishAnimationAtPosition()`](finishanimationatposition.md): jumps straight to the start or the end instead of playing there
