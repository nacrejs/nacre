---
type: reference
native: "android.view.ScaleGestureDetector#getPreviousSpanX"
---

# `ScaleGestureEvent`: `previousSpanX` property

The read-only **`previousSpanX`** property is the distance between the two fingers in the horizontal direction at the previous step, in dp.

## Value

A number, 0 or greater.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is the [`currentSpanX`](currentspanx.md) at the previous scale event.
- When created with [`new ScaleGestureEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  console.log('Horizontal', e.previousSpanX.toFixed(1), '→', e.currentSpanX.toFixed(1), 'dp');
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, while scaling, each step prints what the horizontal distance changed from and to.

## Corresponding Android API

`ScaleGestureDetector.getPreviousSpanX()`. Java is in pixels; here it is converted to dp.

## See also

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
