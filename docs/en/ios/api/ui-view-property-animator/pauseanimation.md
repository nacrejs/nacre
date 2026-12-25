---
type: reference
native: "-[UIViewPropertyAnimator pauseAnimation]"
---

# `UIViewPropertyAnimator`: `pauseAnimation()` method

The **`pauseAnimation()`** method stops the animation at its current progress; afterward it can be scrubbed, reversed, or continued.

## Syntax

```
pauseAnimation()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

- If the animation hasn't started yet, `animations` runs during this call, and an exception thrown inside it propagates unchanged to the caller.
- When the system refuses the call (for example when [`isInterruptible`](isinterruptible.md) is `false` while running, measured), it throws a [`DOMException`](../dom-exception.md) whose `name` is `'InvalidStateError'`.

## Description

- After the call, [`isRunning`](isrunning.md) is `false` and [`state`](state.md) is `'active'` (measured).
- Calling it before the animation has started puts the animation into `'active'`, paused at the start, and the stored `animations` run right there (measured). This is how to control the progress with a finger from the very beginning: pause right after creating the animation, then write [`fractionComplete`](fractioncomplete.md).
- After pausing, continue with [`startAnimation()`](startanimation.md) or [`continueAnimationWithTimingParameters()`](continueanimationwithtimingparameters.md).

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  animations() { box.alpha = 0; },
});
animator.pauseAnimation();
console.log(animator.state, animator.isRunning);
```

**Result**: Prints `active false`.

## Corresponding iOS API

`-[UIViewAnimating pauseAnimation]`.

## See also

- [`fractionComplete`](fractioncomplete.md): scrubs the progress after pausing
- [`startAnimation()`](startanimation.md): continues
