---
type: reference
native: "-[UIViewPropertyAnimator startAnimationAfterDelay:]"
---

# `UIViewPropertyAnimator`: `startAnimationAfterDelay()` method

The **`startAnimationAfterDelay()`** method starts the animation after waiting for a while.

## Syntax

```
startAnimationAfterDelay(delay)
```

### Parameters

**`delay`**

How long to wait, in seconds.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

`delay` doesn't convert to a finite number: `delay must be a finite number, got "abc"`.

**`RangeError`**

`delay` is negative: `delay must not be negative, got -1` (measured).

An exception thrown inside `animations` propagates unchanged to the caller. When the system refuses the call, it throws a [`DOMException`](../dom-exception.md) whose `name` is `'InvalidStateError'`, with the message `startAnimationAfterDelay: the system refused (…)`.

## Description

- After the call, [`state`](state.md) is `'active'` right away, and [`delay`](delay.md) reads as the delay given in this call (measured).
- After the wait, the animation plays as usual; when it finishes, [`finish`](finish-event.md) fires and `state` goes back to `'inactive'` (measured).

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.2, {
  animations() { box.alpha = 0.5; },
});
animator.addEventListener('finish', () => {
  console.log('Finished');
});
animator.startAnimationAfterDelay(0.2);
console.log(animator.state, animator.delay);
```

**Result**: First prints `active 0.2`, then about 0.4 seconds later prints `Finished`.

## Corresponding iOS API

`-[UIViewPropertyAnimator startAnimationAfterDelay:]`.

## See also

- [`startAnimation()`](startanimation.md)
- [`delay`](delay.md)
