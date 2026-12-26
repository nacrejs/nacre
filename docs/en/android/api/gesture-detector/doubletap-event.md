---
type: reference
native: "android.view.GestureDetector.OnDoubleTapListener#onDoubleTap"
---

# `GestureDetector`: `doubletap` event

The **`doubletap`** event is dispatched when the second tap of a double tap is pressed down.

## Syntax

```
detector.addEventListener('doubletap', (event) => { })
```

## Event object

A [`GestureDetectorEvent`](../gesture-detector-event.md), which carries one field besides `type` and `target`:

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

The touch event at that moment.

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## When it is dispatched

- It is dispatched once when, after the first tap lifts, the second tap is pressed within [`ViewConfiguration.doubleTapTimeout`](../view-configuration/doubletaptimeout.md) (300 milliseconds on a Pixel 6) and within [`doubleTapSlop`](../view-configuration/doubletapslop.md) (about 100 dp on a Pixel 6) of the first tap. It is dispatched when the second tap is pressed down, without waiting for the lift.
- On a Pixel 6 (Android 17), a double tap gives `down`, `singletapup`, `doubletap`, `doubletapevent`, `down`, `doubletapevent`, in that order.
- Once `doubletap` is dispatched, [`singletapconfirmed`](singletapconfirmed-event.md) is no longer dispatched.
- It is dispatched synchronously. It is only dispatched after the detector's [`view`](view.md) is put in an activity.

Two taps that are too far apart still count as two separate taps.

## Examples

```js
const photo = new View();
let zoomed = false;
const detector = new GestureDetector();
detector.addEventListener('doubletap', () => {
  zoomed = !zoomed;
  photo.animate({ scaleX: zoomed ? 2 : 1, scaleY: zoomed ? 2 : 1 }, { duration: 200 });
});
detector.view = photo;
```

**Effect**: After `photo` is put in an activity, a double tap zooms it to 2 times, and another double tap shrinks it back to the original size.

## Corresponding Android API

`GestureDetector.OnDoubleTapListener.onDoubleTap(MotionEvent)`. In Java it has to be installed separately with `setOnDoubleTapListener()`; here you listen to the event directly.

## See also

- [`doubletapevent`](doubletapevent-event.md): every touch event within the second tap
- [`singletapconfirmed`](singletapconfirmed-event.md)
