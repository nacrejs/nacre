---
type: reference
native: "android.view.ScaleGestureDetector#getCurrentSpanY"
---

# `ScaleGestureEvent`: `currentSpanY` property

The read-only **`currentSpanY`** property is the distance between the two fingers in the vertical direction at this step, in dp.

## Value

A number, 0 or greater.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- In a two-finger scale it is the magnitude of the difference of their y coordinates.
- When you only want to scale in the vertical direction, use `currentSpanY / previousSpanY` as the factor of this step.
- When created with [`new ScaleGestureEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
const area = new FrameLayout();
const chart = new View();
area.addView(chart);
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  if (e.previousSpanY > 0) {
    chart.scaleY *= e.currentSpanY / e.previousSpanY;
  }
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, spreading two fingers up and down makes `chart` taller in the vertical direction only.

## Corresponding Android API

`ScaleGestureDetector.getCurrentSpanY()`. Java is in pixels; here it is converted to dp.

## See also

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
