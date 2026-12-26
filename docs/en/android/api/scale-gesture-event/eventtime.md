---
type: reference
native: "android.view.ScaleGestureDetector#getEventTime"
---

# `ScaleGestureEvent`: `eventTime` property

The read-only **`eventTime`** property is the time this step happened, in milliseconds, on the same clock as `performance.now()`.

## Value

A number.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is the time the finger was at this position on the screen, not the time the callback runs; events are dispatched synchronously, so `performance.now()` when the callback runs is greater than or equal to it. Measured on a Pixel 6 (Android 17), it is after the acceptance script sent the touch request and before the callback ran.
- It is on the same clock as `performance.now()` and the `eventTime` of [`MotionEvent`](../motion-event.md), so they can be subtracted directly.
- When created with [`new ScaleGestureEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
let began = 0;
scaler.addEventListener('scalebegin', (e) => {
  began = e.eventTime;
});
scaler.addEventListener('scaleend', (e) => {
  console.log('This scale took', Math.round(e.eventTime - began), 'ms');
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, each time a scale ends, the console prints how long that scale took.

## Corresponding Android API

`ScaleGestureDetector.getEventTime()`. Java's time is on the clock of `SystemClock.uptimeMillis()`; here it is converted to the clock of `performance.now()`.

## See also

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
