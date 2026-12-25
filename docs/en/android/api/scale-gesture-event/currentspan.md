---
type: reference
native: "android.view.ScaleGestureDetector#getCurrentSpan"
---

# `ScaleGestureEvent`: `currentSpan` property

The read-only **`currentSpan`** property is the distance between the two fingers at this step, in dp.

## Value

A number, 0 or greater.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- In a two-finger scale it is the distance between the two fingers.
- In a quick scale the system computes it from the distance the second tap has been dragged; it isn't the distance between two real fingers, and it doesn't equal the hypotenuse computed from `currentSpanX` and `currentSpanY`. On a Pixel 6 (Android 17), dragging down 300 pixels read about 225 dp at the end.
- When created with [`new ScaleGestureEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  console.log('Fingers are', e.currentSpan.toFixed(1), 'dp apart, the previous step was', e.previousSpan.toFixed(1), 'dp');
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, scaling prints the distance of this step and of the previous step.

## Corresponding Android API

`ScaleGestureDetector.getCurrentSpan()`. Java is in pixels; here it is converted to dp.

## See also

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
