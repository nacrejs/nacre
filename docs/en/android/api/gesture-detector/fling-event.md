---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onFling"
---

# `GestureDetector`: `fling` event

The **`fling`** event is dispatched when the finger lifts while moving fast, carrying the velocity at the moment of lifting.

## Syntax

```
detector.addEventListener('fling', (event) => { })
```

## Event object

A [`GestureDetectorFlingEvent`](../gesture-detector-fling-event.md), which carries four fields besides `type` and `target`:

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

The touch event of the lift. Its `type` is `'touchend'`.

**[`downEvent`](../gesture-detector-fling-event/downevent.md)**

The touch event at the moment the finger was pressed down.

**[`velocityX`](../gesture-detector-fling-event/velocityx.md)**, **[`velocityY`](../gesture-detector-fling-event/velocityy.md)**

The velocity at the moment of lifting, in dp/s, positive to the right and downward.

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## When it is dispatched

- When the finger lifts, it is dispatched only if the velocity exceeds [`minimumFlingVelocity`](../view-configuration/minimumflingvelocity.md) (about 50 dp/s on a Pixel 6). If the finger drags slowly and then lifts, it isn't dispatched.
- It is dispatched at most once per gesture, and it is the last event of the detector in that gesture.
- It is dispatched synchronously. It is only dispatched after the detector's [`view`](view.md) is put in an activity.

On a Pixel 6 (Android 17), sliding to the right across 300 pixels in 305 milliseconds gives a `velocityX` of 380.9 dp/s; handing the same touch to a [`VelocityTracker`](../velocity-tracker.md) computes 381.3 dp/s.

## Examples

```js
const area = new FrameLayout();
const card = new TextView();
card.text = 'Fling me';
area.addView(card);

const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  card.translationX += e.deltaX;
});
detector.addEventListener('fling', (e) => {
  // Slide the distance covered in another 0.2 s at the velocity on release
  card.animate({ translationX: card.translationX + e.velocityX * 0.2 }, { duration: 200 });
});
detector.view = area;
```

**Effect**: After `area` is put in an activity, a finger drags `card` left and right; when it is flung out quickly, `card` slides a bit further in that direction, and the faster the fling, the further it slides.

## Corresponding Android API

`GestureDetector.OnGestureListener.onFling(e1, e2, velocityX, velocityY)`. The velocities are converted from pixels per second to dp/s.

## See also

- [`GestureDetectorFlingEvent`](../gesture-detector-fling-event.md)
- [`pan`](pan-event.md)
- [`VelocityTracker`](../velocity-tracker.md): computes velocity at any time
