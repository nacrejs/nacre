---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onShowPress"
---

# `GestureDetector`: `showpress` event

The **`showpress`** event is dispatched when, after a finger is pressed down, it hasn't moved or lifted and [`ViewConfiguration.tapTimeout`](../view-configuration/taptimeout.md) has passed. At this point you can show the view in its pressed look.

## Syntax

```
detector.addEventListener('showpress', (event) => { })
```

## Event object

A [`GestureDetectorEvent`](../gesture-detector-event.md), which carries one field besides `type` and `target`:

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

The touch event at that moment.

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## When it is dispatched

- It is dispatched once when a finger is pressed down, held still, and `ViewConfiguration.tapTimeout` (100 milliseconds on a Pixel 6) has passed.
- A quick tap that lifts right away doesn't dispatch it: on a Pixel 6 (Android 17), a tap gives only `down`, `singletapup`, `singletapconfirmed`.
- While holding still, `showpress` comes before [`longpress`](longpress-event.md). It is still dispatched when [`isLongpressEnabled`](islongpressenabled.md) is `false`.
- It is dispatched synchronously when the timeout fires. It is only dispatched after the detector's [`view`](view.md) is put in an activity.

This event makes the pressed look appear after a short wait: in a scrollable list, if the finger is pressed and slides right away, the item doesn't flash its pressed look.

## Examples

```js
const row = new TextView();
row.text = 'An item in a list';
const detector = new GestureDetector();
detector.addEventListener('showpress', () => {
  row.alpha = 0.6;
});
row.addEventListener('touchend', () => {
  row.alpha = 1;
});
row.addEventListener('touchcancel', () => {
  row.alpha = 1;
});
detector.view = row;
```

**Effect**: After `row` is put in an activity, holding it for about 0.1 seconds makes it fade, and it is restored when the finger lifts or when the gesture is taken away by a scrollable parent.

## Corresponding Android API

`GestureDetector.OnGestureListener.onShowPress(MotionEvent)`.

## See also

- [`down`](down-event.md)
- [`ViewConfiguration.tapTimeout`](../view-configuration/taptimeout.md)
