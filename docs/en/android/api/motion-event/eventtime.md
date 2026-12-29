---
type: reference
native: "android.view.MotionEvent#getEventTime"
---

# `MotionEvent`: `eventTime` property

The read-only **`eventTime`** property is the time this event happened, in milliseconds.

## Value

A number.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is the time the finger was at this position on the screen, not the time the callback runs.
- Within the same gesture, a later event's `eventTime` is never smaller than an earlier one's.
- Each sample in [`history`](history.md) has its own `eventTime`, all earlier than that of this event.
- Accurate to the millisecond.
- When created with [`new MotionEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const strip = new TextView(e.activity);
  /** @type {number | null} */
  let last = null;
  strip.addEventListener('touchmove', (ev) => {
    if (last !== null) console.log('Since the last one', (ev.eventTime - last).toFixed(1), 'ms');
    last = ev.eventTime;
  });
  strip.addEventListener('touchend', () => {
    last = null;
  });
  e.activity.setContentView(strip);
});
```

**Effect**: After `strip` is put in an activity, while a finger moves on it, the console prints how many milliseconds apart two consecutive `touchmove` events are.

## Corresponding Android API

`MotionEvent.getEventTime()`.

## See also

- [`downTime`](downtime.md)
- [`history`](history.md)
