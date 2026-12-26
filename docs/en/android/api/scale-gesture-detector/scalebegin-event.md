---
type: reference
native: "android.view.ScaleGestureDetector.OnScaleGestureListener#onScaleBegin"
---

# `ScaleGestureDetector`: `scalebegin` event

The **`scalebegin`** event is dispatched when the detector recognizes that a scale begins, once for each scale gesture.

## Syntax

```
scaler.addEventListener('scalebegin', (event) => { })
```

## Event object

A [`ScaleGestureEvent`](../scale-gesture-event.md), carrying the values at the moment it began:

| Field | Meaning |
| --- | --- |
| [`focusX`](../scale-gesture-event/focusx.md), [`focusY`](../scale-gesture-event/focusy.md) | The center of the gesture, relative to the view the detector is on, in dp |
| [`currentSpan`](../scale-gesture-event/currentspan.md) and the others | How far apart the two fingers are now, in dp |
| [`scaleFactor`](../scale-gesture-event/scalefactor.md) | The factor compared with the previous step |
| [`eventTime`](../scale-gesture-event/eventtime.md) | The time, in milliseconds |

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## When it is dispatched

- It is dispatched when two fingers are on the view and begin to spread apart or pinch together.
- Quick scale ([`isQuickScaleEnabled`](isquickscaleenabled.md) is `true`): it is dispatched when, after a tap, the second tap is held and begins to drag. Measured on a Pixel 6 (Android 17), it is the first event of this scale.
- Several [`scale`](scale-event.md) events follow, and finally one [`scaleend`](scaleend-event.md).
- It is dispatched synchronously. It is only dispatched after the detector's [`view`](view.md) is put in an activity.

## Examples

```js
const area = new FrameLayout();
const photo = new View();
area.addView(photo);
/** @type {number} */
let startScale = 1;
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scalebegin', () => {
  startScale = photo.scaleX;
  console.log('Scale began, now', startScale, 'times');
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, each time a scale begins, the console prints the current factor of `photo`.

## Corresponding Android API

`ScaleGestureDetector.OnScaleGestureListener.onScaleBegin(detector)`. In Java, returning `false` can keep this scale from beginning; here the event is dispatched synchronously and calling `preventDefault()` cancels the host view's default touch handling.

## See also

- [`scale`](scale-event.md), [`scaleend`](scaleend-event.md)
- [`ScaleGestureEvent`](../scale-gesture-event.md)
