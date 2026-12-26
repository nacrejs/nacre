---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onSingleTapUp"
---

# `GestureDetector`: `singletapup` event

The **`singletapup`** event is dispatched when the finger lifts after a tap: it was pressed down, didn't move out of the range of a pan, and lifted.

## Syntax

```
detector.addEventListener('singletapup', (event) => { })
```

## Event object

A [`GestureDetectorEvent`](../gesture-detector-event.md), which carries one field besides `type` and `target`:

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

The touch event at that moment.

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## When it is dispatched

- After a tap, it is dispatched when the finger lifts, right after [`down`](down-event.md).
- It doesn't wait for a second tap: in a double tap, it is dispatched once when the first tap lifts, and not again when the second tap lifts. To wait until it is confirmed not to be a double tap, use [`singletapconfirmed`](singletapconfirmed-event.md).
- After the finger moves more than [`touchSlop`](../view-configuration/touchslop.md) it counts as a pan, and the lift doesn't dispatch it.
- It is dispatched synchronously. It is only dispatched after the detector's [`view`](view.md) is put in an activity.

On a Pixel 6 (Android 17), a tap gives `down`, `singletapup`, `singletapconfirmed` in that order; a double tap gives `down`, `singletapup`, `doubletap`, `doubletapevent`, `down`, `doubletapevent`.

## Examples

```js
const button = new TextView();
button.text = 'Tap me';
const detector = new GestureDetector();
detector.addEventListener('singletapup', () => {
  console.log('Tapped');
});
detector.view = button;
```

**Effect**: After `button` is put in an activity, a tap prints `Tapped` in the console right away, without waiting for the double tap time limit.

If you only need to respond to a tap, the view's [`click`](../view/click-event.md) event is simpler and doesn't need a detector.

## Corresponding Android API

`GestureDetector.OnGestureListener.onSingleTapUp(MotionEvent)`.

## See also

- [`singletapconfirmed`](singletapconfirmed-event.md): after it is confirmed not to be a double tap
- [`click`](../view/click-event.md)
