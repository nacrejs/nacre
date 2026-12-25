---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onFling"
---

# `GestureDetectorFlingEvent`: `velocityY` property

The read-only **`velocityY`** property is the velocity in the vertical direction when the finger was lifted, in dp/s, positive downward.

## Value

A number, which can be negative.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Positive downward, negative upward.
- Its magnitude doesn't exceed [`maximumFlingVelocity`](../view-configuration/maximumflingvelocity.md).
- When created with [`new GestureDetectorFlingEvent()`](constructor.md) without it, it is `0`.

## Examples

```js
const sheetArea = new FrameLayout();
const sheet = new View();
sheetArea.addView(sheet);
const detector = new GestureDetector();
detector.addEventListener('fling', (e) => {
  if (e.velocityY > 1000) {
    sheet.animate({ translationY: 600 }, { duration: 200 });
  }
});
detector.view = sheetArea;
```

**Effect**: After `sheetArea` is put in an activity, a quick fling downward (faster than 1000 dp/s) slides `sheet` down by 600 dp.

## Corresponding Android API

`velocityY` of `GestureDetector.OnGestureListener.onFling(e1, e2, velocityX, velocityY)`. In Java it is pixels per second; here it is converted to dp/s.

## See also

- [`velocityX`](velocityx.md)
- [Units](../units.md#speed-dp-per-second)
