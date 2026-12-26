---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onLongPress"
---

# `GestureDetector`: `longpress` event

The **`longpress`** event is dispatched when a finger is pressed down, doesn't move, and has been held long enough.

## Syntax

```
detector.addEventListener('longpress', (event) => { })
```

## Event object

A [`GestureDetectorEvent`](../gesture-detector-event.md), which carries one field besides `type` and `target`:

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

The touch event at that moment.

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## When it is dispatched

- It is dispatched once when a finger is pressed down, doesn't move, and [`ViewConfiguration.longPressTimeout`](../view-configuration/longpresstimeout.md) (400 milliseconds on a Pixel 6) has passed. It is dispatched while the finger is still down, without waiting for the lift.
- [`down`](down-event.md) and [`showpress`](showpress-event.md) come before it: on a Pixel 6 (Android 17), holding for 1 second gives `down`, `showpress`, `longpress`, in that order.
- It isn't dispatched when [`isLongpressEnabled`](islongpressenabled.md) is `false`.
- It is dispatched synchronously when the timeout fires. It is only dispatched after the detector's [`view`](view.md) is put in an activity.

## Examples

```js
const photo = new TextView();
photo.text = 'Hold to preview';
const detector = new GestureDetector();
detector.addEventListener('longpress', () => {
  photo.performHapticFeedback('longPress');
  console.log('Open the preview');
});
detector.view = photo;
```

**Effect**: After `photo` is put in an activity, holding it for 0.4 seconds makes the phone vibrate once and prints `Open the preview` in the console.

If you only need to respond to a long press, the view's [`longclick`](../view/longclick-event.md) event is simpler and doesn't need a detector.

## Corresponding Android API

`GestureDetector.OnGestureListener.onLongPress(MotionEvent)`.

## See also

- [`isLongpressEnabled`](islongpressenabled.md)
- [`longclick`](../view/longclick-event.md): the long press on a view
