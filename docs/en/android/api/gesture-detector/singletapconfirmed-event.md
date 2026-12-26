---
type: reference
native: "android.view.GestureDetector.OnDoubleTapListener#onSingleTapConfirmed"
---

# `GestureDetector`: `singletapconfirmed` event

The **`singletapconfirmed`** event is dispatched when a tap is confirmed not to be a double tap: there was a tap, and [`ViewConfiguration.doubleTapTimeout`](../view-configuration/doubletaptimeout.md) has passed without a second tap.

## Syntax

```
detector.addEventListener('singletapconfirmed', (event) => { })
```

## Event object

A [`GestureDetectorEvent`](../gesture-detector-event.md), which carries one field besides `type` and `target`:

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

The touch event at that moment.

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## When it is dispatched

- After a tap, it waits `ViewConfiguration.doubleTapTimeout` from the lift, and is dispatched if there is no second tap. On a Pixel 6 (Android 17), a tap gives `down`, `singletapup`, and 300 milliseconds later `singletapconfirmed`.
- It isn't dispatched for a double tap; [`doubletap`](doubletap-event.md) is dispatched instead.
- It is dispatched synchronously when the timeout fires. It is only dispatched after the detector's [`view`](view.md) is put in an activity.

## Examples

```js
const photo = new TextView();
photo.text = 'Tap once to show the caption, twice to zoom in';
const detector = new GestureDetector();
detector.addEventListener('singletapconfirmed', () => {
  console.log('Show the caption');
});
detector.addEventListener('doubletap', () => {
  console.log('Zoom in');
});
detector.view = photo;
```

**Effect**: After `photo` is put in an activity, a tap prints `Show the caption` after about 300 milliseconds; a double tap prints only `Zoom in`.

When you don't need to tell a double tap apart on the same view, use [`singletapup`](singletapup-event.md) or the view's [`click`](../view/click-event.md); they don't wait those 300 milliseconds.

## Corresponding Android API

`GestureDetector.OnDoubleTapListener.onSingleTapConfirmed(MotionEvent)`. In Java it has to be installed separately with `setOnDoubleTapListener()`; here you listen to the event directly.

## See also

- [`doubletap`](doubletap-event.md)
- [`ViewConfiguration.doubleTapTimeout`](../view-configuration/doubletaptimeout.md)
- [Responding to touch and gestures](../../guides/touch.md#telling-a-single-tap-from-a-double-tap)
