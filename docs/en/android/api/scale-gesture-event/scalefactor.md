---
type: reference
native: "android.view.ScaleGestureDetector#getScaleFactor"
---

# `ScaleGestureEvent`: `scaleFactor` property

The read-only **`scaleFactor`** property is the scale factor of this step compared with the previous step: greater than 1 is enlarging and less than 1 is reducing.

## Value

A number, greater than 0, with no unit.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Each step is relative to the previous step. Multiplying the `scaleFactor` of every step from `scalebegin` on gives the total factor from the start of the scale to now.
- In a two-finger scale it is roughly `currentSpan / previousSpan`.
- In a quick scale it is greater than 1 when dragging down and less than 1 when dragging up. It isn't the ratio of two distances, and it can't be derived from `currentSpan` and `previousSpan`. On a Pixel 6 (Android 17), tapping once and dragging the second tap down 300 pixels gave a `scaleFactor` of 1.0145 for the last `scale`.
- When created with [`new ScaleGestureEvent()`](constructor.md) without it, it is `1`.

## Examples

```js
const area = new FrameLayout();
const photo = new View();
area.addView(photo);
let total = 1;
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scalebegin', () => {
  total = 1;
});
scaler.addEventListener('scale', (e) => {
  total *= e.scaleFactor;
  console.log('So far this scale is', total.toFixed(2), 'times');
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, each scale is counted from 1 times, and the console prints how many times it has been enlarged or reduced in total up to this step.

## Corresponding Android API

`ScaleGestureDetector.getScaleFactor()`.

## See also

- [`ScaleGestureEvent`](../scale-gesture-event.md)
- [`scale`](../scale-gesture-detector/scale-event.md)
