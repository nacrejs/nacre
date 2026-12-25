---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onFling"
---

# `GestureDetectorFlingEvent`: `velocityX` property

The read-only **`velocityX`** property is the velocity in the horizontal direction when the finger was lifted, in dp/s, positive to the right.

## Value

A number, which can be negative.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Positive to the right, negative to the left.
- In a `fling` dispatched by the detector, the velocity in at least one direction is greater in magnitude than [`minimumFlingVelocity`](../view-configuration/minimumflingvelocity.md), and the magnitude in each direction doesn't exceed [`maximumFlingVelocity`](../view-configuration/maximumflingvelocity.md).
- On a Pixel 6 (Android 17), sliding to the right across 300 pixels in 305 milliseconds read 380.9 dp/s.
- When created with [`new GestureDetectorFlingEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
const pager = new FrameLayout();
let page = 0;
const detector = new GestureDetector();
detector.addEventListener('fling', (e) => {
  if (Math.abs(e.velocityX) < Math.abs(e.velocityY)) return;
  page += e.velocityX < 0 ? 1 : -1;
  console.log('Turned to page', page);
});
detector.view = pager;
```

**Effect**: After `pager` is put in an activity, a quick fling to the left adds one to the page number; a fling to the right subtracts one. A vertical fling doesn't turn the page.

## Corresponding Android API

`velocityX` of `GestureDetector.OnGestureListener.onFling(e1, e2, velocityX, velocityY)`. In Java it is pixels per second; here it is converted to dp/s.

## See also

- [`velocityY`](velocityy.md)
- [Units](../units.md#speed-dp-per-second)
