---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onDown"
---

# `GestureDetector`: `down` event

The **`down`** event is dispatched when a finger is pressed onto the view the detector is on.

## Syntax

```
detector.addEventListener('down', (event) => { })
```

## Event object

A [`GestureDetectorEvent`](../gesture-detector-event.md), which carries one field besides `type` and `target`:

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

The touch event of the press. Its `type` is `'touchstart'`, and its position is relative to the view the detector is on, in dp.

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## When it is dispatched

- It is dispatched each time a finger is pressed down, before the other events of the same gesture.
- In a double tap, the press of the second tap also dispatches it once, after [`doubletap`](doubletap-event.md) and the first [`doubletapevent`](doubletapevent-event.md).
- It is dispatched synchronously. It is only dispatched after the detector's [`view`](view.md) is put in an activity.
- It is only dispatched after the detector's [`view`](view.md) is put in an activity. You can add listeners while the detector isn't attached.

## Examples

```js
const card = new TextView();
card.text = 'Press me';
const detector = new GestureDetector();
detector.addEventListener('down', (e) => {
  const touch = e.motionEvent;
  if (touch === null) return;
  const p = touch.pointers[0];
  console.log('Pressed at', p.x.toFixed(1), p.y.toFixed(1));
});
detector.view = card;
```

**Effect**: After `card` is put in an activity, pressing a finger down prints the position of the press in the console. On a Pixel 6 (Android 17), a tap at the exact center of the view read an `x` of half the view's width.

## Corresponding Android API

`GestureDetector.OnGestureListener.onDown(MotionEvent)`. Java's callback must return a boolean; here the event is dispatched synchronously and calling `preventDefault()` cancels the host view's default touch handling.

## See also

- [`GestureDetector`](../gesture-detector.md#the-order-of-events): which events several gestures dispatch, in order
- [`touchstart`](../view/touchstart-event.md): the press event on a view
