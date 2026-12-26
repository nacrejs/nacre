---
type: reference
native: "android.view.View#setOnTouchListener"
---

# `View`: `touchend` event

The **`touchend`** event is dispatched when a finger lifts from the screen.

## Syntax

```
view.addEventListener('touchend', (event) => { })
```

## Event object

A [`MotionEvent`](../motion-event.md):

- [`pointers`](../motion-event/pointers.md): the fingers on the screen at the moment of lifting, including the one that is lifting, with positions relative to this view, in [dp](../units.md).
- [`actionIndex`](../motion-event/actionindex.md): which one in `pointers` is lifting. With one finger it is `0`.
- [`downTime`](../motion-event/downtime.md): the same as the `touchstart` of this gesture.
- [`eventTime`](../motion-event/eventtime.md): the time of the lift, in milliseconds, on the same clock as `performance.now()`.
- `target` is this view.

Cancelable: `cancelable` is `true`, and calling `preventDefault()` prevents this lift from firing `click`.

## When it is dispatched

- When a finger lifts, it is dispatched to the view that took the gesture. It is also dispatched when the finger lifts outside the view. For the rules on taking a gesture, see [`touchstart`](touchstart-event.md#when-it-is-dispatched).
- When several fingers are down, it is dispatched once for each finger that lifts, with `actionIndex` pointing to the one that lifted.
- When the gesture is taken away midway by a scrollable parent view, [`touchcancel`](touchcancel-event.md) is dispatched instead, and there is no `touchend` afterward.
- The runtime dispatches it synchronously when the system handles the lift.

A gesture ends with `touchend` or `touchcancel`, only one of the two.

The view has to be on an activity to receive it. You can add listeners while the view is free.

## Examples

```js
const card = new TextView();
card.text = 'Try holding';
card.addEventListener('touchend', (e) => {
  const held = e.eventTime - e.downTime;
  console.log('Held for ' + Math.round(held) + ' ms');
});
```

**Effect**: After `card` is put in an activity, holding it down and releasing prints in the console how long it was held.

## Corresponding Android API

`ACTION_UP` and `ACTION_POINTER_UP` received in `View.setOnTouchListener(View.OnTouchListener)`. Coordinates are in dp.

## See also

- [`touchstart`](touchstart-event.md), [`touchcancel`](touchcancel-event.md)
- [`VelocityTracker`](../velocity-tracker.md): how fast the finger was at release
- [Responding to touch and gestures](../../guides/touch.md)
