---
type: reference
native: "android.view.ScaleGestureDetector.OnScaleGestureListener#onScaleEnd"
---

# `ScaleGestureDetector`: `scaleend` event

The **`scaleend`** event is dispatched when a scale ends.

## Syntax

```
scaler.addEventListener('scaleend', (event) => { })
```

## Event object

A [`ScaleGestureEvent`](../scale-gesture-event.md), carrying the values at the moment it ended.

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## When it is dispatched

- Quick scale: it is dispatched when the second tap lifts. Measured on a Pixel 6 (Android 17), it is the last event of this scale.
- Two-finger scale: it is dispatched when one finger lifts and only one is left.
- Each [`scalebegin`](scalebegin-event.md) is followed by one `scaleend`.
- It is dispatched synchronously. It is only dispatched after the detector's [`view`](view.md) is put in an activity.

## Examples

```js
const area = new FrameLayout();
const photo = new View();
area.addView(photo);
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scaleend', () => {
  if (photo.scaleX < 1) {
    photo.animate({ scaleX: 1, scaleY: 1 }, { duration: 200 });
  }
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, scaling `photo` smaller than its original size and releasing makes it spring back to the original size in 0.2 seconds.

## Corresponding Android API

`ScaleGestureDetector.OnScaleGestureListener.onScaleEnd(detector)`.

## See also

- [`scalebegin`](scalebegin-event.md), [`scale`](scale-event.md)
