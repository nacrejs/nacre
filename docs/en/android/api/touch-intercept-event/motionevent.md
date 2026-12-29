---
type: reference
---

# `TouchInterceptEvent`: `motionEvent` property

The read-only **`motionEvent`** property is the touch event at the moment the container queries whether to intercept.

## Value

A [`MotionEvent`](../motion-event.md), or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- When the runtime dispatches [`touchintercept`](../view-group.md#events), it isn't `null`. Each pointer's `x` and `y` are relative to this [`ViewGroup`](../view-group.md)'s top-left corner, in `px`.
- Its `type` is `'touchstart'`, `'touchmove'`, `'touchend'`, or `'touchcancel'`, matching the underlying touch action.
- When created with [`new TouchInterceptEvent()`](constructor.md) without it, it is `null`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const panel = new LinearLayout(e.activity);
  panel.addEventListener('touchintercept', (ev) => {
    if (ev.motionEvent !== null && ev.motionEvent.pointers.length > 0) {
      console.log(ev.motionEvent.pointers[0].y);
    }
  });
});
```

**Effect**: Even before the gesture is intercepted while touches still go to a child view, `panel` can keep reading the pointer's native `px` coordinates.

## Corresponding Android API

The `ev` parameter received by `ViewGroup.onInterceptTouchEvent(MotionEvent ev)`.

## See also

- [`MotionEvent`](../motion-event.md)
- [`ViewGroup`: `touchintercept` event](../view-group.md#events)
