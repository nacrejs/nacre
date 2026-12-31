---
type: reference
native: android.view.VelocityTracker
---

# `VelocityTracker`

**`VelocityTracker`** computes touch gesture velocities from [`MotionEvent`](motion-event.md) samples (for fling direction and inertia speed). Call `recycle()` when finished.

**Inheritance**: none.

## Constructor

Cannot be constructed with `new`; call `VelocityTracker.obtain()`.

## Static methods

| Method | Description |
| --- | --- |
| `obtain()` | Obtains a new `VelocityTracker` instance |

## Instance methods

| Method | Description |
| --- | --- |
| `addMovement(event)` | Feeds a [`MotionEvent`](motion-event.md) touch sample to the tracker |
| `computeCurrentVelocity(units, maxVelocity?)` | Computes current velocity (`units`: e.g. `1000` for px/sec, optional `maxVelocity` clamp) |
| `getXVelocity(id?)` | Returns horizontal velocity (optionally for pointer `id`) |
| `getYVelocity(id?)` | Returns vertical velocity (optionally for pointer `id`) |
| `recycle()` | Recycles the tracker; subsequent method calls throw `TypeError` |

## Examples

```js
const tracker = VelocityTracker.obtain();
view.addEventListener('touchmove', (e) => {
  tracker.addMovement(e);
  tracker.computeCurrentVelocity(1000);
  console.log(tracker.getXVelocity(), tracker.getYVelocity());
});
view.addEventListener('touchend', () => {
  tracker.recycle();
});
```

## Corresponding Android API

`android.view.VelocityTracker`.

## See also

- [`MotionEvent`](motion-event.md)
- [Responding to touch and gestures](../guides/touch.md)
