---
type: reference
native: "-[UIViewPropertyAnimator addAnimations:delayFactor:]"
---

# `UIViewPropertyAnimator`: `addAnimations()` method

The **`addAnimations()`** method adds another `animations` function to the animation. Change view properties inside it.

## Syntax

```
addAnimations(animation[, { delayFactor }])
```

### Parameters

**`animation`**

A function. It takes no arguments, and its return value is ignored.

**`options.delayFactor`**

Optional, a ratio from 0 to 1. The changes in this function start `delayFactor × duration` seconds after the animation starts, and finish over the remaining `(1 - delayFactor) × duration` seconds. When omitted, it is 0.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

| Situation | Error |
| --- | --- |
| `animation` isn't a function | `addAnimations: animation must be a function, got 5` |
| `delayFactor` doesn't convert to a finite number | `delayFactor must be a finite number, got "x"` |

**`RangeError`**

`delayFactor` isn't between 0 and 1: `delayFactor must be between 0 and 1, got 2` (measured).

When the animation is already running, an exception thrown inside the function propagates unchanged to the caller. When the system refuses the call, it throws a [`DOMException`](../dom-exception.md) whose `name` is `'InvalidStateError'`, with the message `addAnimations: the system refused (…)`.

## Description

- Before the animation starts, the function is **stored, not run** (measured). When the animation starts, all stored functions run in the order they were added (measured).
- When added while the animation is already running, the function runs right there during this call (measured), and the changes in it animate from how the views look right now.
- After the animation ends, the functions that ran are not kept. To play it again, first add new functions, then call [`startAnimation()`](startanimation.md): the new functions run in that call, and when it finishes playing, the same `finish` listener receives it again (measured).

## Examples

```js
const title = new UIView();
const subtitle = new UIView();
const animator = new UIViewPropertyAnimator(0.6);
animator.addAnimations(() => { title.alpha = 1; });
animator.addAnimations(() => { subtitle.alpha = 1; }, { delayFactor: 0.5 });
animator.startAnimation();
```

**Effect**: `title` fades in over 0.6 seconds; `subtitle` waits 0.3 seconds, then fades in over 0.3 seconds.

## Corresponding iOS API

`-[UIViewImplicitlyAnimating addAnimations:]` and `-[UIViewImplicitlyAnimating addAnimations:delayFactor:]` are a single method in JS, with `delayFactor` in the options.

## See also

- [When `animations` runs](../ui-view-property-animator.md#when-animations-runs)
