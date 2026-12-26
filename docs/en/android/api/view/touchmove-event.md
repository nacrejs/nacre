---
type: reference
native: "android.view.View#setOnTouchListener"
---

# `View`: `touchmove` event

The **`touchmove`** event is dispatched when a finger that is down moves.

## Syntax

```
view.addEventListener('touchmove', (event) => { })
```

## Event object

A [`MotionEvent`](../motion-event.md):

- [`pointers`](../motion-event/pointers.md): the current position of each finger, relative to this view, in [dp](../units.md). After a finger moves out of the view, it is still relative to this view and can be negative or larger than the view's width and height.
- [`actionIndex`](../motion-event/actionindex.md): `null`.
- [`history`](../motion-event/history.md): the samples after the previous event and before this one, from earliest to latest. When a finger moves, the system accumulates several samples into one event; to draw a smooth trail, use them too.
- [`downTime`](../motion-event/downtime.md), [`eventTime`](../motion-event/eventtime.md): in milliseconds, on the same clock as `performance.now()`.
- `target` is this view.

Cancelable: `cancelable` is `true`, and calling `preventDefault()` cancels the view's pressed state and subsequent `click` for this gesture.

## When it is dispatched

- It is dispatched when a finger moves after being pressed down and before lifting. On a Pixel 6 (Android 17), a 305-millisecond swipe received 27 `touchmove` events, each with `history`.
- It is only given to the view that took the gesture: the finger was pressed down on it and it is listening to touch events. For the rules, see [`touchstart`](touchstart-event.md#when-it-is-dispatched).
- The runtime dispatches it synchronously when the system handles the move.

The view has to be on an activity to receive it. You can add listeners while the view is free.

## Examples

```js
const canvas = new TextView();
canvas.text = 'Draw here';
/** @type {{ x: number, y: number }[]} */
const points = [];
canvas.addEventListener('touchmove', (e) => {
  for (const sample of e.history) {
    points.push({ x: sample.pointers[0].x, y: sample.pointers[0].y });
  }
  points.push({ x: e.pointers[0].x, y: e.pointers[0].y });
});
canvas.addEventListener('touchend', () => console.log(points.length));
```

**Effect**: After `canvas` is put in an activity, holding it down, drawing a stroke and releasing prints in the console how many points this stroke recorded, which is more than the number of `touchmove` events: the samples in `history` were recorded too.

## Corresponding Android API

`ACTION_MOVE` received in `View.setOnTouchListener(View.OnTouchListener)`. Java's methods such as `getHistoricalX(i)` are replaced by the `history` array, with coordinates in dp.

## See also

- [`touchstart`](touchstart-event.md), [`touchend`](touchend-event.md)
- [`MotionEvent`: `history`](../motion-event/history.md)
- [Responding to touch and gestures](../../guides/touch.md#moving-a-view-with-the-finger)
