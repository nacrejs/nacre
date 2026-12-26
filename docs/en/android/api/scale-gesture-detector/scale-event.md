---
type: reference
native: "android.view.ScaleGestureDetector.OnScaleGestureListener#onScale"
---

# `ScaleGestureDetector`: `scale` event

The **`scale`** event is dispatched when the fingers move during a scale, carrying how much it has been enlarged or reduced compared with the previous step.

## Syntax

```
scaler.addEventListener('scale', (event) => { })
```

## Event object

A [`ScaleGestureEvent`](../scale-gesture-event.md). The most used fields:

**[`scaleFactor`](../scale-gesture-event/scalefactor.md)**

The factor compared with the previous step: greater than 1 is enlarging, and less than 1 is reducing. Multiplying the `scaleFactor` of every step gives the total factor from the start of the scale to now.

**[`focusX`](../scale-gesture-event/focusx.md)**, **[`focusY`](../scale-gesture-event/focusy.md)**

The center of the gesture, relative to the view the detector is on, in dp.

For the other fields see [`ScaleGestureEvent`](../scale-gesture-event.md).

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## When it is dispatched

- Between [`scalebegin`](scalebegin-event.md) and [`scaleend`](scaleend-event.md), it is dispatched once for each move of the fingers.
- In a quick scale, dragging down enlarges and dragging up reduces. On a Pixel 6 (Android 17), tapping once and dragging the second tap down 300 pixels received 33 `scale` events, all with a `scaleFactor` greater than 1, and the center of the gesture was at the position of the press.
- It is dispatched synchronously. It is only dispatched after the detector's [`view`](view.md) is put in an activity.

## Examples

```js
const area = new FrameLayout();
const photo = new View();
area.addView(photo);
let zoom = 1;
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  zoom = Math.min(4, Math.max(1, zoom * e.scaleFactor));
  photo.scaleX = zoom;
  photo.scaleY = zoom;
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, `photo` is enlarged and reduced as you scale, with the original size as the minimum and 4 times as the maximum.

## Corresponding Android API

`ScaleGestureDetector.OnScaleGestureListener.onScale(detector)`, in which you read `getScaleFactor()` and so on from the detector. Here the values are on the event object. When Java's `onScale` returns `false`, the factor of the next step is counted from the last step that returned `true`; here nothing is returned, and each step's `scaleFactor` is relative to the previous step.

## See also

- [`ScaleGestureEvent`: `scaleFactor`](../scale-gesture-event/scalefactor.md)
- [Responding to touch and gestures](../../guides/touch.md#pinch-to-zoom)
