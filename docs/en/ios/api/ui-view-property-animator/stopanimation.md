---
type: reference
native: "-[UIViewPropertyAnimator stopAnimation:]"
---

# `UIViewPropertyAnimator`: `stopAnimation()` method

The **`stopAnimation()`** method stops the animation where it is.

## Syntax

```
stopAnimation(withoutFinishing)
```

### Parameters

**`withoutFinishing`**

A boolean, converted with `Boolean()`.

| Value | Effect |
| --- | --- |
| `true` | Ends it immediately: [`state`](state.md) becomes `'inactive'` right away, and **[`finish`](finish-event.md) doesn't fire** (measured). The views stay as they look on screen right now |
| `false` | Stops and waits: `state` becomes `'stopped'` (measured). You must then call [`finishAnimationAtPosition()`](finishanimationatposition.md) to decide where the views stop, and `finish` fires at that point |

### Return value

None (`undefined`).

### Exceptions

When the system refuses the call, it throws a [`DOMException`](../dom-exception.md) whose `name` is `'InvalidStateError'`, with the message `stopAnimation: the system refused (…)`, with the reason the system gave in the parentheses.

## Description

If what you do when the animation ends should also happen when it is stopped partway, use `stopAnimation(false)` plus `finishAnimationAtPosition()`, so that `finish` always arrives. `stopAnimation(true)` suits the case where "this animation is discarded and nothing needs to be done".

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  animations() { box.alpha = 0; },
});
animator.startAnimation();
animator.stopAnimation(true);
console.log(animator.state, animator.isRunning);
```

**Result**: Prints `inactive false`, and `finish` doesn't fire.

## Corresponding iOS API

`-[UIViewAnimating stopAnimation:]`.

## See also

- [`finishAnimationAtPosition()`](finishanimationatposition.md)
- [Three states](../ui-view-property-animator.md#three-states)
