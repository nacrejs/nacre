---
type: reference
native: "android.view.VelocityTracker#computeCurrentVelocity"
---

# `VelocityTracker`: `getVelocity()` method

The **`getVelocity()`** method returns the velocity of a finger right now, in dp/s.

## Syntax

```
getVelocity()
getVelocity({ pointerId, maxVelocity })
```

### Parameters

**`options.pointerId`**

Optional. Which finger to read, its `id` in [`pointers`](../motion-event/pointers.md), an integer from 0 to 31. Converted with `Number()` and then truncated: `'0'` gives `0`. If omitted, it reads the finger the system is currently tracking; with only one finger, that is the one. With several fingers, pass the `id` of the one to read.

**`options.maxVelocity`**

Optional. The upper limit of the velocity, in dp/s, 0 or greater. A computed velocity above it is treated as it. If omitted, there is no limit.

When the whole options is `null` or omitted, it is the same as an empty object.

### Return value

A frozen object `{ x, y }`, in dp/s: `x` is positive to the right and `y` is positive downward. Each call returns a new object.

It returns `null` when this finger has no data: no event has been handed over yet, [`clear()`](clear.md) was called, or the events handed over have no finger with this `pointerId`.

### Exceptions

**`TypeError`**

- options isn't an object, for example a number is passed: `getVelocity: parameter is not of type 'object', got 5`.
- `pointerId` can't be converted to a finite number: `getVelocity: pointerId: expected a finite number, got "abc"`.
- `maxVelocity` can't be converted to a finite number: `getVelocity: maxVelocity: expected a finite number, got "abc"`.

**`RangeError`**

- `pointerId` isn't between 0 and 31: `getVelocity: pointerId must be between 0 and 31, got 32`.
- `maxVelocity` is negative: `getVelocity: maxVelocity must not be negative, got -1`.

## Description

- The velocity is computed on the spot from the events recorded, so reading after handing over new events gives a new value.
- Reading after `touchend` was handed over gives the velocity at the moment of release.
- `maxVelocity` limits the magnitude in each direction. With 1000 dp per second to the right and a `maxVelocity` of 500, `x` reads 500. When it is exceeded in the negative direction, it reads `-maxVelocity`.
- When you want to do inertial sliding after release, you can set `maxVelocity` to [`maximumFlingVelocity`](../view-configuration/maximumflingvelocity.md), the same upper limit the system uses for a fling.

## Examples

```js
const tracker = new VelocityTracker();
const t0 = Math.floor(performance.now());
tracker.addMovement(new MotionEvent('touchstart', {
  pointers: [{ id: 0, x: 100, y: 300 }], actionIndex: 0, downTime: t0, eventTime: t0,
}));
for (let i = 1; i <= 5; i++) {
  tracker.addMovement(new MotionEvent('touchmove', {
    pointers: [{ id: 0, x: 100 + i * 10, y: 300 }], downTime: t0, eventTime: t0 + i * 10,
  }));
}
const v = tracker.getVelocity();
const capped = tracker.getVelocity({ maxVelocity: 500 });
const other = tracker.getVelocity({ pointerId: 7 });
if (v !== null && capped !== null) console.log(Math.round(v.x), capped.x, other);
```

**Result**: The console prints `1000 500 null`: 10 dp to the right every 10 milliseconds is 1000 dp per second; limited to 500; the finger with id 7 has no data.

## Corresponding Android API

`VelocityTracker.computeCurrentVelocity(1000, maxVelocity)` followed by reading `getXVelocity(pointerId)` and `getYVelocity(pointerId)`. Here one call returns both directions, in dp/s; Java returns `0` for a finger with no data, and here it returns `null`.

## See also

- [`addMovement()`](addmovement.md)
- [`GestureDetectorFlingEvent`](../gesture-detector-fling-event.md): the velocity carried when a detector recognizes a fling
- [Units](../units.md#speed-dp-per-second)
