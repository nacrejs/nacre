---
type: reference
native: "android.view.ScaleGestureDetector#getCurrentSpanX"
---

# `ScaleGestureEvent`: `currentSpanX` property

The read-only **`currentSpanX`** property is the distance between the two fingers in the horizontal direction at this step, in dp.

## Value

A number, 0 or greater.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- In a two-finger scale it is the magnitude of the difference of their x coordinates.
- When you only want to scale in the horizontal direction (for example to widen a timeline), use `currentSpanX / previousSpanX` as the factor of this step.
- When created with [`new ScaleGestureEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
const area = new FrameLayout();
const timeline = new View();
area.addView(timeline);
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  if (e.previousSpanX > 0) {
    timeline.scaleX *= e.currentSpanX / e.previousSpanX;
  }
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, spreading two fingers left and right widens `timeline` in the horizontal direction only.

## Corresponding Android API

`ScaleGestureDetector.getCurrentSpanX()`. Java is in pixels; here it is converted to dp.

## See also

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
