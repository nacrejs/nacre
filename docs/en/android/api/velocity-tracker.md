---
type: reference
native: android.view.VelocityTracker
status: partial
---

# `VelocityTracker`

A **`VelocityTracker`** works out how fast a finger is moving right now from a series of touch events handed to it. Velocity is in dp/s.

A common use is to read the velocity when the finger lifts, to decide whether to keep sliding after release and how far. The app hands touch events to it in the listeners of [`touchstart`](view/touchstart-event.md), [`touchmove`](view/touchmove-event.md) and [`touchend`](view/touchend-event.md); it can also be handed events you made yourself with [`new MotionEvent()`](motion-event/constructor.md).

It doesn't belong to any view or activity and can be used at any time. It is reclaimed automatically once there are no references to it, and needs no manual release.

**Inheritance**: `VelocityTracker` doesn't extend any other class.

## Constructor

[`VelocityTracker()`](velocity-tracker/constructor.md)

Creates a `VelocityTracker` that hasn't recorded any data yet.

## Instance methods

| Method | Description |
| --- | --- |
| [`addMovement()`](velocity-tracker/addmovement.md) | Records a touch event |
| [`getVelocity()`](velocity-tracker/getvelocity.md) | Reads the velocity of a finger right now |
| [`clear()`](velocity-tracker/clear.md) | Forgets all the recorded data |

## Examples

### Reading the velocity at release

Start from a blank app.

```js
application.addEventListener('activitycreate', (e) => {
  const strip = new TextView();
  strip.text = 'Swipe here';
  strip.textSize = 24;

  const tracker = new VelocityTracker();
  strip.addEventListener('touchstart', (ev) => tracker.addMovement(ev));
  strip.addEventListener('touchmove', (ev) => tracker.addMovement(ev));
  strip.addEventListener('touchend', (ev) => {
    tracker.addMovement(ev);
    const v = tracker.getVelocity();
    if (v !== null) console.log('Velocity at release', Math.round(v.x), Math.round(v.y));
  });

  e.activity.contentView = strip;
});
```

**Effect**: Swiping a finger to the right and lifting prints the velocity at release in the console, and the first number is positive. On a Pixel 6 (Android 17), sliding across 300 pixels in 305 milliseconds read about 381 dp/s.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `VelocityTracker.obtain()` | `new VelocityTracker()` |
| `tracker.recycle()` | Not needed |
| `tracker.addMovement(event)` | `tracker.addMovement(event)` |
| `tracker.computeCurrentVelocity(1000, max)` then `getXVelocity(id)`, `getYVelocity(id)` | `tracker.getVelocity({ pointerId: id, maxVelocity: max })` returns `{ x, y }`, in dp/s |
| A finger with no data reads `0` | A finger with no data reads `null` |
| `tracker.clear()` | `tracker.clear()` |

## See also

- [Responding to touch and gestures](../guides/touch.md#velocity-at-release)
- [`MotionEvent`](motion-event.md): the touch events handed to it
- [`GestureDetectorFlingEvent`](gesture-detector-fling-event.md): the velocity carried when a detector recognizes a fling
- [Units](units.md#speed-dp-per-second)
