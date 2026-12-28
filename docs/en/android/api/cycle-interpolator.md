---
type: reference
native: android.view.animation.CycleInterpolator
status: partial
---

# `CycleInterpolator`

**`CycleInterpolator`** represents a speed curve that swings back and forth following a sine.

The curve is sin(2π × cycles × t), where `t` is the progress of time and `cycles` is how many round trips it makes. The value swings between −1 and 1, and when `cycles` is an integer it is 0 at both 0 and 1.

When the value's progress is 1 it takes the end value, and when it is −1 it takes the end value mirrored around the start. So in an animation that uses it, the property swings on both sides of the start and finally returns to the start: it suits a "shake on a wrong input" effect.

**Inheritance**: [`BaseInterpolator`](base-interpolator.md) → `CycleInterpolator`

## Constructor

[`CycleInterpolator()`](cycle-interpolator/constructor.md)

Creates an interpolator that swings back and forth. `cycles` is required.

## Instance methods

Inherits [`getInterpolation()`](base-interpolator/getinterpolation.md) from [`BaseInterpolator`](base-interpolator.md). There are no readable properties; once created, it can't be changed.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const field = new TextView(e.activity);
  field.text = 'Wrong password';
  e.activity.setContentView(field);

  const shake = new ObjectAnimator({
    target: field,
    propertyName: 'translationX',
    values: [0, 24],
    duration: 400,
    interpolator: new CycleInterpolator(3),
  });
  shake.start();
});
```

**Effect**: After the activity appears, "Wrong password" shakes left and right 3 times, each time 24 px away from its position, and finally returns to its position.

## Corresponding Android API

`new CycleInterpolator(float cycles)`.

## See also

- [`BaseInterpolator`](base-interpolator.md): all interpolators
- [Making views move](../guides/animation.md#changing-the-speed-curve)
