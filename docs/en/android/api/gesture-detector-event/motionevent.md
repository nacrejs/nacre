---
type: reference
---

# `GestureDetectorEvent`: `motionEvent` property

The read-only **`motionEvent`** property is the touch event at the moment the detector recognized this gesture.

## Value

A [`MotionEvent`](../motion-event.md), or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- In events dispatched by the detector, it isn't `null`. Positions are relative to the view the detector is on, in dp.
- Its `type` says which kind of touch event it is: [`down`](../gesture-detector/down-event.md) carries `'touchstart'`, [`pan`](../gesture-detector/pan-event.md) carries `'touchmove'`, [`fling`](../gesture-detector/fling-event.md) carries `'touchend'`, and [`doubletapevent`](../gesture-detector/doubletapevent-event.md) uses it to tell whether it is the press, move or lift of the second tap.
- When created with [`new GestureDetectorEvent()`](constructor.md) without it, it is `null`.

## Examples

```js
const card = new TextView();
const detector = new GestureDetector();
detector.addEventListener('singletapup', (e) => {
  const touch = e.motionEvent;
  if (touch === null) return;
  const p = touch.pointers[0];
  const half = p.x < 100 ? 'left' : 'right';
  console.log('Tapped on the', half);
});
detector.view = card;
```

**Effect**: After `card` is put in an activity, tapping within 100 dp of its left edge prints `Tapped on the left`; otherwise it prints `Tapped on the right`.

## Corresponding Android API

The `MotionEvent` parameter of the callbacks of `GestureDetector.OnGestureListener` and `OnDoubleTapListener`. The second parameter `e2` that `onScroll` and `onFling` receive is also it.

## See also

- [`MotionEvent`](../motion-event.md)
- [`GestureDetectorPanEvent`: `downEvent`](../gesture-detector-pan-event/downevent.md): the touch event at the moment of the press
