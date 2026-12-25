---
type: reference
native: "android.view.ScaleGestureDetector#getFocusX"
---

# `ScaleGestureEvent`: `focusX` property

The read-only **`focusX`** property is the x coordinate of the center of the scale gesture, relative to the view the detector is on, in dp.

## Value

A number, which can be fractional.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- In a two-finger scale it is the midpoint of the two fingers.
- In a quick scale it is the position where the second tap was pressed. On a Pixel 6 (Android 17), a tap at the exact center of a 411.4 dp wide view read 205.7.
- It is measured from the left edge of the view the detector is on and increases to the right.
- When created with [`new ScaleGestureEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scalebegin', (e) => {
  console.log('Scaling around', e.focusX.toFixed(1), e.focusY.toFixed(1));
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, when a scale begins, the position of the center of the gesture is printed. To enlarge content around the finger, use it as the center point of the scale.

## Corresponding Android API

`ScaleGestureDetector.getFocusX()`. Java is in pixels; here it is converted to dp.

## See also

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
