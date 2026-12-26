---
type: reference
native: android.view.GestureDetector.OnGestureListener
---

# `GestureDetectorFlingEvent`

**`GestureDetectorFlingEvent`** represents a fling: the finger is lifted while moving fast. It carries the velocity at the moment of lifting and the touch event at the moment of the press.

**Inheritance**: [`Event`](event.md) → [`GestureDetectorEvent`](gesture-detector-event.md) → `GestureDetectorFlingEvent`

## Constructor

[`GestureDetectorFlingEvent()`](gesture-detector-fling-event/constructor.md)

Creates a `GestureDetectorFlingEvent`. The runtime creates it itself when the detector dispatches `fling`; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out listeners.

## Instance properties

It also inherits [`motionEvent`](gesture-detector-event/motionevent.md) from [`GestureDetectorEvent`](gesture-detector-event.md) (the touch event of the lift) and the properties of [`Event`](event.md). The properties in the table below are all read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`downEvent`](gesture-detector-fling-event/downevent.md) <small>read-only</small> | The touch event at the moment the finger was pressed down |
| [`velocityX`](gesture-detector-fling-event/velocityx.md) <small>read-only</small> | The horizontal velocity at the moment of lifting, in dp/s, positive to the right |
| [`velocityY`](gesture-detector-fling-event/velocityy.md) <small>read-only</small> | The vertical velocity at the moment of lifting, in dp/s, positive downward |

These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Which events are this class

| Object | Events |
| --- | --- |
| [`GestureDetector`](gesture-detector.md) | [`fling`](gesture-detector/fling-event.md) |

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## Examples

```js
const strip = new TextView();
strip.text = 'Fling left or right';
const detector = new GestureDetector();
detector.addEventListener('fling', (e) => {
  if (Math.abs(e.velocityX) > Math.abs(e.velocityY)) {
    console.log(e.velocityX > 0 ? 'Flung right' : 'Flung left', Math.round(e.velocityX));
  }
});
detector.view = strip;
```

**Effect**: After `strip` is put in an activity, sliding a finger quickly off it to the right prints `Flung right` and the velocity (dp/s) in the console. On a Pixel 6 (Android 17), sliding across 300 pixels in 305 milliseconds read about 381 dp/s.

## Corresponding Android API

`GestureDetector.OnGestureListener.onFling(e1, e2, velocityX, velocityY)`. `e1` is `downEvent` and `e2` is `motionEvent`; the velocities are converted from pixels per second to dp/s.

## See also

- [`fling`](gesture-detector/fling-event.md) event
- [`VelocityTracker`](velocity-tracker.md): computes velocity at any time
- [Units](units.md#speed-dp-per-second)
