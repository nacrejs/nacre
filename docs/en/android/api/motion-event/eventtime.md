---
type: reference
native: "android.view.MotionEvent#getEventTime"
---

# `MotionEvent`: `eventTime` property

The read-only **`eventTime`** property is the time this event happened, in milliseconds, on the same clock as `performance.now()`.

## Value

A number.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is the time the finger was at this position on the screen, not the time the callback runs; events are dispatched synchronously, so `performance.now()` when the callback runs is greater than or equal to it.
- Within the same gesture, a later event's `eventTime` is never smaller than an earlier one's.
- Each sample in [`history`](history.md) has its own `eventTime`, all earlier than that of this event.
- It is accurate to the millisecond and may have a fractional part.
- When created with [`new MotionEvent()`](constructor.md) without it, it is `0`.

On a Pixel 6 (Android 17), sliding across 300 pixels took 305 milliseconds: the `downTime` of the first event and the `eventTime` of the last event differ by 305.

## Examples

```js
const strip = new TextView();
/** @type {number | null} */
let last = null;
strip.addEventListener('touchmove', (e) => {
  if (last !== null) console.log('Since the last one', (e.eventTime - last).toFixed(1), 'ms');
  last = e.eventTime;
});
strip.addEventListener('touchend', () => {
  last = null;
});
```

**Effect**: After `strip` is put in an activity, while a finger moves on it, the console prints how many milliseconds apart two consecutive `touchmove` events are.

## Corresponding Android API

`MotionEvent.getEventTime()`. Java's time is on the clock of `SystemClock.uptimeMillis()`; here it is converted to the clock of `performance.now()`.

## See also

- [`downTime`](downtime.md)
- [`history`](history.md)
