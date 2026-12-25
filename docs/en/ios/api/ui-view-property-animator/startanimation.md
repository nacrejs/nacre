---
type: reference
native: "-[UIViewPropertyAnimator startAnimation]"
---

# `UIViewPropertyAnimator`: `startAnimation()` method

The **`startAnimation()`** method starts the animation, or continues it from where it was paused.

## Syntax

```
startAnimation()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

- An exception thrown inside `animations` propagates unchanged to the caller (measured). In that case the animation still starts.
- When the system refuses the call, it throws a [`DOMException`](../dom-exception.md) whose `name` is `'InvalidStateError'`, with the message `startAnimation: the system refused (…)`, with the reason the system gave in the parentheses.

## Description

- If the animation hasn't started yet ([`state`](state.md) is `'inactive'`), the stored `animations` run right there during this call, in the order they were added (measured). When the call returns, the properties already read back as their end values (measured); the change on screen happens over the following [`duration`](duration.md) seconds.
- After the call, `state` is `'active'` and [`isRunning`](isrunning.md) is `true` (measured).
- Calling it while paused continues from where it was paused, in the direction given by [`isReversed`](isreversed.md) (measured).
- To call it again after the animation has finished, first add new functions with [`addAnimations()`](addanimations.md); the new functions run during this call (measured).

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.3, {
  animations() { box.alpha = 0.25; },
});
animator.startAnimation();
console.log(animator.state, box.alpha);
```

**Result**: Prints `active 0.25`, and the square fades over 0.3 seconds.

## Corresponding iOS API

`-[UIViewAnimating startAnimation]`.

## See also

- [`startAnimationAfterDelay()`](startanimationafterdelay.md)
- [`pauseAnimation()`](pauseanimation.md)
