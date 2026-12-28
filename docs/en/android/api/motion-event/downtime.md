---
type: reference
native: "android.view.MotionEvent#getDownTime"
---

# `MotionEvent`: `downTime` property

The read-only **`downTime`** property is the time the first finger was pressed down in this gesture, in milliseconds.

## Value

A number.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Every event of the same gesture (from the first finger being pressed down to the last finger lifting or `touchcancel`) has the same `downTime`.
- In the `touchstart` of the first finger, `downTime` equals [`eventTime`](eventtime.md).
- It can be subtracted from [`eventTime`](eventtime.md) in the same gesture to calculate how long the gesture has been held.
- Accurate to the millisecond.
- When created with [`new MotionEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const button = new TextView(e.activity);
  button.text = 'Hold me';
  button.addEventListener('touchend', (ev) => {
    console.log('Pressed for', Math.round(ev.eventTime - ev.downTime), 'ms');
  });
  e.activity.setContentView(button);
});
```

**Effect**: After `button` is put in an activity, pressing and lifting prints in the console how long it was pressed.

## Corresponding Android API

`MotionEvent.getDownTime()`.

## See also

- [`eventTime`](eventtime.md)
- [`performance`](../performance.md)
