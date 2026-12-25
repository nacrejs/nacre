---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onScroll"
---

# `GestureDetectorPanEvent`: `deltaY` property

The read-only **`deltaY`** property is how far the finger has moved in the vertical direction from the previous `pan` to this one, in dp, positive downward.

## Value

A number, which can be fractional or negative.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Moving down is positive, up negative.
- The first `pan` of a pan is counted from the position of the press. The `deltaY` of all the `pan` events added up is the vertical distance the finger has traveled from the position of the press to the last `pan`.
- It is measured relative to the view the detector is on. When the detector is on a view that moves along with the finger, what is measured isn't the distance the finger travels on the screen: put the detector on a parent view that doesn't move.
- When created with [`new GestureDetectorPanEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
const sheetArea = new FrameLayout();
const sheet = new View();
sheetArea.addView(sheet);

const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  sheet.translationY = Math.max(0, sheet.translationY + e.deltaY);
});
detector.view = sheetArea;
```

**Effect**: After `sheetArea` is put in an activity, dragging down moves `sheet` down with the finger; dragging back up stops at the original position and doesn't go higher.

## Corresponding Android API

`distanceY` of `GestureDetector.OnGestureListener.onScroll(e1, e2, distanceX, distanceY)`. `deltaY` equals `-distanceY` converted to dp.

## See also

- [`deltaX`](deltax.md)
- [`pan`](../gesture-detector/pan-event.md)
