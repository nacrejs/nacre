---
type: reference
native: "android.view.GestureDetector.OnDoubleTapListener#onDoubleTapEvent"
---

# `GestureDetector`: `doubletapevent` event

The **`doubletapevent`** event is dispatched once for each touch event (press, move, lift) received within the second tap of a double tap.

## Syntax

```
detector.addEventListener('doubletapevent', (event) => { })
```

## Event object

A [`GestureDetectorEvent`](../gesture-detector-event.md), which carries one field besides `type` and `target`:

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

The touch event of this occurrence. Its `type` says which kind it is: `'touchstart'`, `'touchmove'` or `'touchend'`.

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## When it is dispatched

- After [`doubletap`](doubletap-event.md) is recognized, it is dispatched once for the press of the second tap, once for each move while the second tap is held and moving, and once for the lift of the second tap.
- On a Pixel 6 (Android 17), a double tap gives `down`, `singletapup`, `doubletap`, `doubletapevent`, `down`, `doubletapevent`: once for the press and once for the lift of the second tap.
- It is dispatched synchronously. It is only dispatched after the detector's [`view`](view.md) is put in an activity.

## Examples

To follow the finger of the second tap when it is held and dragged up and down to adjust a size, use it:

```js
const map = new View();
/** @type {number | null} */
let startY = null;
const detector = new GestureDetector();
detector.addEventListener('doubletapevent', (e) => {
  const touch = e.motionEvent;
  if (touch === null) return;
  const y = touch.pointers[0].y;
  if (touch.type === 'touchstart') {
    startY = y;
  } else if (touch.type === 'touchmove' && startY !== null) {
    console.log('The second tap was dragged down by', (y - startY).toFixed(1), 'dp');
  } else if (touch.type === 'touchend') {
    startY = null;
  }
});
detector.view = map;
```

**Effect**: After `map` is put in an activity, tap once, then hold the second tap and drag down, and the console prints how many dp it was dragged down.

For this kind of one-finger zoom, [`ScaleGestureDetector`](../scale-gesture-detector.md) already recognizes it (quick scale), and it is simpler to use that directly.

## Corresponding Android API

`GestureDetector.OnDoubleTapListener.onDoubleTapEvent(MotionEvent)`.

## See also

- [`doubletap`](doubletap-event.md)
- [`ScaleGestureDetector`: `isQuickScaleEnabled`](../scale-gesture-detector/isquickscaleenabled.md)
