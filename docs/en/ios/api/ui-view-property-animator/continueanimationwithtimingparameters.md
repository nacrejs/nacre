---
type: reference
native: "-[UIViewPropertyAnimator continueAnimationWithTimingParameters:durationFactor:]"
---

# `UIViewPropertyAnimator`: `continueAnimationWithTimingParameters()` method

The **`continueAnimationWithTimingParameters()`** method continues a paused animation from where it is, optionally with a new timing curve and a new remaining duration.

## Syntax

```
continueAnimationWithTimingParameters(parameters, { durationFactor })
```

### Parameters

**`parameters`**

The timing curve to use from here on: [`UICubicTimingParameters`](../ui-cubic-timing-parameters.md), [`UISpringTimingParameters`](../ui-spring-timing-parameters.md), or `null`. `null` keeps the original curve.

**`options.durationFactor`**

Required. How long the rest of the animation takes, as a multiple of [`duration`](duration.md): the remaining time is `durationFactor × duration` seconds.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

| Situation | Error |
| --- | --- |
| `parameters` is neither a timing curve object nor `null` | `continueAnimationWithTimingParameters needs a UICubicTimingParameters, a UISpringTimingParameters or null, got an object` |
| `durationFactor` isn't given | `continueAnimationWithTimingParameters: durationFactor is required` |
| `durationFactor` doesn't convert to a finite number | `durationFactor must be a finite number, got "x"` |

**`RangeError`**

`durationFactor` is negative: `durationFactor must not be negative, got -1` (measured).

**`DOMException`**

When the system refuses the call, `name` is `'InvalidStateError'`, and the message explains why (for example, calling it while `'inactive'` throws `InvalidStateError: UIViewPropertyAnimator.continueAnimationWithTimingParameters requires active state`, measured; other refused states are **not individually verified in the simulator**).

## Description

- After the call, [`isRunning`](isrunning.md) is `true` (measured).
- The direction depends on [`isReversed`](isreversed.md). In the acceptance tests, pausing at 0.5, setting it to reversed, and continuing with a spring ends back at the start: the `position` of [`finish`](finish-event.md) is `'start'`, and the properties return to their original values (measured).
- The typical use is at the moment of release: while the finger drags, keep the animation paused and change [`fractionComplete`](fractioncomplete.md); on release, continue with a spring that has an initial velocity, so the animation's speed matches the finger's when it lifted. For how to compute the initial velocity, see [`initialVelocity`](../ui-spring-timing-parameters/initialvelocity.md).

## Examples

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(1, {
  curve: 'linear',
  animations() { box.alpha = 0; },
});
animator.addEventListener('finish', (e) => {
  console.log(e.position, box.alpha);
});
animator.pauseAnimation();
animator.fractionComplete = 0.5;
animator.isReversed = true;
animator.continueAnimationWithTimingParameters(
  new UISpringTimingParameters({ dampingRatio: 1 }),
  { durationFactor: 0.3 },
);
```

**Result**: The square returns to fully opaque over 0.3 seconds, then `start 1` is printed.

## Corresponding iOS API

`-[UIViewImplicitlyAnimating continueAnimationWithTimingParameters:durationFactor:]`.

## See also

- [`pauseAnimation()`](pauseanimation.md)
- [Making an interruptible animation](../../guides/interruptible-animations.md)
