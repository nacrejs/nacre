---
type: reference
native: "android.view.ScaleGestureDetector#getPreviousSpan"
---

# `ScaleGestureEvent`: `previousSpan` property

The read-only **`previousSpan`** property is the distance between the two fingers at the previous step, in dp.

## Value

A number, 0 or greater.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is the [`currentSpan`](currentspan.md) at the previous scale event.
- When created with [`new ScaleGestureEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  const change = e.currentSpan - e.previousSpan;
  console.log(change > 0 ? 'Spread by' : 'Pinched by', Math.abs(change).toFixed(1), 'dp');
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, when two fingers scale, each step prints how many dp the fingers spread or pinched.

## Corresponding Android API

`ScaleGestureDetector.getPreviousSpan()`. Java is in pixels; here it is converted to dp.

## See also

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
