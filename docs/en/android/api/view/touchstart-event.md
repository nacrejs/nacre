---
type: reference
native: "android.view.View#setOnTouchListener"
---

# `View`: `touchstart` event

The **`touchstart`** event is dispatched when a finger is pressed onto the view.

## Syntax

```
view.addEventListener('touchstart', (event) => { })
```

## Event object

A [`MotionEvent`](../motion-event.md):

- [`pointers`](../motion-event/pointers.md): every finger on the screen, with positions in [dp](../units.md) relative to this view, and also positions relative to the screen.
- [`actionIndex`](../motion-event/actionindex.md): which one in `pointers` was pressed down. With one finger it is `0`.
- [`downTime`](../motion-event/downtime.md), [`eventTime`](../motion-event/eventtime.md): the time the first finger was pressed down and the time of this event, in milliseconds, on the same clock as `performance.now()`. In the `touchstart` of the first finger the two are equal.
- `target` is this view.

It can't be canceled: `cancelable` is `false` and `preventDefault()` has no effect.

## When it is dispatched

- When the first finger is pressed onto the view.
- When another finger is pressed down while fingers are already down, it is also dispatched once, with `actionIndex` pointing to the newly pressed finger.
- After the system finishes handling the press, the runtime dispatches it on the next turn, not at the moment the system handles the touch.

**Listening takes the whole gesture**: when a view has a listener for any of `touchstart`, [`touchmove`](touchmove-event.md), [`touchend`](touchend-event.md) and [`touchcancel`](touchcancel-event.md) (or has an attached [`GestureDetector`](../gesture-detector.md) or [`ScaleGestureDetector`](../scale-gesture-detector.md) that has listeners), the view takes this gesture when a finger is pressed down:

- The later `touchmove` and `touchend` events all go to it. They go to it even after the finger moves out of the view.
- Its parent views don't receive the touch events of this gesture. Touch events don't propagate upward.
- Its own [`click`](click-event.md), [`longclick`](longclick-event.md) and pressed state work as usual.
- The view doesn't have to be tappable: a view that only listens to touch events also takes the whole gesture.
- After all the touch event listeners are removed, the next gesture pressed on this view is given to the parent view.
- A scrollable parent view can still take it away midway, and the view then receives `touchcancel`. To keep it from being taken away, use [`disallowsParentIntercept`](disallowsparentintercept.md).

A view whose [`isEnabled`](isenabled.md) is `false` doesn't receive touch events.

The view has to be on an activity to receive it. You can add listeners while the view is free, and it starts receiving once the view is put in an activity; if it is taken out and put back, the listener is still there.

## Examples

```js
const pad = new TextView();
pad.text = 'Press me';
pad.addEventListener('touchstart', (e) => {
  const p = e.pointers[0];
  console.log(p.x.toFixed(1), p.y.toFixed(1), e.actionIndex);
});
```

**Effect**: After `pad` is put in an activity, pressing at its exact center prints the position of the press and `0` in the console. On a Pixel 6 (Android 17), pressing at the exact center of a 411.4 × 44.6 dp view read `205.7 22.1 0`.

## Corresponding Android API

`ACTION_DOWN` and `ACTION_POINTER_DOWN` received in `View.setOnTouchListener(View.OnTouchListener)`. Java's listener has to return "handled" on the spot to take the gesture; here having a listener takes it. Coordinates are in dp, not pixels.

## See also

- [`touchmove`](touchmove-event.md), [`touchend`](touchend-event.md), [`touchcancel`](touchcancel-event.md)
- [`MotionEvent`](../motion-event.md)
- [Responding to touch and gestures](../../guides/touch.md#reading-the-fingers-position)
