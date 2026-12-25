---
type: reference
native: "+[UIViewPropertyAnimator runningPropertyAnimatorWithDuration:delay:options:animations:completion:]"
---

# `UIViewPropertyAnimator.runningPropertyAnimatorWithDuration()` static method

The **`UIViewPropertyAnimator.runningPropertyAnimatorWithDuration()`** static method creates an animation, starts it right away, and returns it.

## Syntax

```
UIViewPropertyAnimator.runningPropertyAnimatorWithDuration(duration, { animations[, delay][, options] })
```

### Parameters

**`duration`**

The length of the animation, in seconds.

**`options.animations`**

A function, required. It runs right there during this call (measured). Change view properties inside it.

**`options.delay`**

How long to wait before starting, in seconds. Optional; defaults to 0.

**`options.options`**

The timing curve and other options, an array of strings. Optional. The values are the same as the `options` of [`UIView.animateWithDuration()`](../ui-view/animatewithduration.md), for example `['curveEaseOut', 'allowUserInteraction']`.

### Return value

A `UIViewPropertyAnimator` that has already started, with [`isRunning`](isrunning.md) `true` (measured). The returned animation is the same as one created with the constructor: it can be paused, scrubbed, and reversed, and it fires [`finish`](finish-event.md) when it ends (measured).

### Exceptions

**`TypeError`**

| Situation | Error |
| --- | --- |
| `animations` isn't given, or isn't a function | `UIViewPropertyAnimator.runningPropertyAnimatorWithDuration: animations must be a function` |
| `duration` or `delay` doesn't convert to a finite number | `duration must be a finite number, got "abc"` |
| `options.options` isn't an array | `options must be an array of option names` |
| `options.options` contains an unrecognized name | `options has no value "bounce"; expected one of: …`, followed by all the values |

**`RangeError`**

`duration` or `delay` is negative: `duration must not be negative, got -1`.

An exception thrown inside `animations` propagates unchanged to the caller (measured). In that case the animation still starts; the caller just doesn't get it.

## Description

When called inside the `animations` of another animation, it inherits the outer animation's duration, timing curve, and other options, unless `options.options` includes an option such as `'overrideInheritedDuration'`.

## Examples

```js
const toast = new UIView();
toast.alpha = 0;
const animator = UIViewPropertyAnimator.runningPropertyAnimatorWithDuration(0.25, {
  options: ['curveEaseOut'],
  animations() { toast.alpha = 1; },
});
console.log(animator.isRunning);
```

**Effect**: The console prints `true`, and `toast` fades in over 0.25 seconds.

## Corresponding iOS API

`+[UIViewPropertyAnimator runningPropertyAnimatorWithDuration:delay:options:animations:completion:]`. `completion:` is replaced by the [`finish`](finish-event.md) event on the returned animation.

## See also

- [`UIViewPropertyAnimator()`](constructor.md): create it, then decide yourself when to start it
