---
type: reference
native: "android.view.ScaleGestureDetector#getFocusY"
---

# `ScaleGestureEvent`: `focusY` property

The read-only **`focusY`** property is the y coordinate of the center of the scale gesture, relative to the view the detector is on, in dp.

## Value

A number, which can be fractional.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- In a two-finger scale it is the midpoint of the two fingers.
- In a quick scale it is the position where the second tap was pressed.
- It is measured from the top edge of the view the detector is on and increases downward.
- When created with [`new ScaleGestureEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  console.log(e.focusY < 200 ? 'Scaling in the upper part' : 'Scaling in the lower part');
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, while scaling, the console prints which part it is in, depending on whether the center of the gesture is within 200 dp of the top edge.

## Corresponding Android API

`ScaleGestureDetector.getFocusY()`. Java is in pixels; here it is converted to dp.

## See also

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
