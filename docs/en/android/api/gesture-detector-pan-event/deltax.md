---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onScroll"
---

# `GestureDetectorPanEvent`: `deltaX` property

The read-only **`deltaX`** property is how far the finger has moved in the horizontal direction from the previous `pan` to this one, in dp, positive to the right.

## Value

A number, which can be fractional or negative.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Moving to the right is positive, to the left negative.
- The first `pan` of a pan is counted from the position of the press. So the `deltaX` of all the `pan` events added up is the horizontal distance the finger has traveled from the position of the press to the last `pan`; this was measured on a Pixel 6 (Android 17).
- It is measured relative to the view the detector is on. When the detector is on a view that moves along with the finger, what is measured isn't the distance the finger travels on the screen: put the detector on a parent view that doesn't move.
- When created with [`new GestureDetectorPanEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
const track = new FrameLayout();
const thumb = new View();
thumb.layout = { width: 40, height: 40 };
track.addView(thumb);

const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  thumb.translationX = Math.max(0, Math.min(280, thumb.translationX + e.deltaX));
});
detector.view = track;
```

**Effect**: After `track` is put in an activity, dragging left and right moves `thumb` sideways with the finger, limited to between 0 and 280 dp.

## Corresponding Android API

`distanceX` of `GestureDetector.OnGestureListener.onScroll(e1, e2, distanceX, distanceY)`. `distanceX` is the previous position minus this one, in pixels; `deltaX` is this position minus the previous one, in dp: `deltaX` equals `-distanceX` converted to dp.

## See also

- [`deltaY`](deltay.md)
- [`pan`](../gesture-detector/pan-event.md)
