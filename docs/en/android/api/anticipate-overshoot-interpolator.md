---
type: reference
native: android.view.animation.AnticipateOvershootInterpolator
status: partial
---

# `AnticipateOvershootInterpolator`

**`AnticipateOvershootInterpolator`** represents a speed curve that first pulls back, then overshoots the end, and finally returns to the end.

It is [`AnticipateInterpolator`](anticipate-interpolator.md) and [`OvershootInterpolator`](overshoot-interpolator.md) put together: in the first half of the time it pulls back and then moves forward, and in the second half it overshoots the end and comes back. How far it pulls back and overshoots is determined by `tension × extraTension`, which is 2 × 1.5 by default. It is 0 at 0 and 1 at 1.

**Inheritance**: [`BaseInterpolator`](base-interpolator.md) → `AnticipateOvershootInterpolator`

## Constructor

[`AnticipateOvershootInterpolator()`](anticipate-overshoot-interpolator/constructor.md)

Creates an interpolator that goes past both ends. `tension` and `extraTension` can both be left out.

## Instance methods

Inherits [`getInterpolation()`](base-interpolator/getinterpolation.md) from [`BaseInterpolator`](base-interpolator.md). There are no readable properties; once created, it can't be changed.

## Examples

```js
const both = new AnticipateOvershootInterpolator();
console.log(both.getInterpolation(0), both.getInterpolation(1));
console.log(both.getInterpolation(0.1) < 0, both.getInterpolation(0.9) > 1);
```

**Result**: The console prints `0 1`, then `true true`.

## Corresponding Android API

`new AnticipateOvershootInterpolator()`, `(float tension)` and `(float tension, float extraTension)`. In JS both parameters go in options, and you can give just one of them.

## See also

- [`BaseInterpolator`](base-interpolator.md): all interpolators
- [Making views move](../guides/animation.md#changing-the-speed-curve)
