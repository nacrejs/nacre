---
type: reference
---

# `TouchInterceptEvent`: `motionEvent` property

The read-only **`motionEvent`** property is the touch event at the moment the container queries whether to intercept.

## Value

A [`MotionEvent`](../motion-event.md), or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- When the runtime dispatches [`touchintercept`](../view-group/touchintercept-event.md), it isn't `null`. Each pointer's `x` and `y` are relative to this [`ViewGroup`](../view-group.md)'s top-left corner, in dp, and can be handed straight to [`VelocityTracker.addMovement()`](../velocity-tracker/addmovement.md).
- Its `type` is `'touchstart'`, `'touchmove'`, `'touchend'`, or `'touchcancel'`, matching the underlying touch action.
- When created with [`new TouchInterceptEvent()`](constructor.md) without it, it is `null`.

## Examples

```js
const panel = new LinearLayout();
const tracker = new VelocityTracker();
panel.addEventListener('touchintercept', (e) => {
  if (e.motionEvent !== null) tracker.addMovement(e.motionEvent);
});
```

**Effect**: Even before the gesture is intercepted while touches still go to a child view, `panel` can keep recording pointer positions and velocity samples.

## Corresponding Android API

The `ev` parameter received by `ViewGroup.onInterceptTouchEvent(MotionEvent ev)`.

## See also

- [`MotionEvent`](../motion-event.md)
- [`ViewGroup`: `touchintercept` event](../view-group/touchintercept-event.md)
