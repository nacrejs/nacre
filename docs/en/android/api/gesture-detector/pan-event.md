---
type: reference
native: "android.view.GestureDetector.OnGestureListener#onScroll"
---

# `GestureDetector`: `pan` event

The **`pan`** event is dispatched while a finger is panning: it starts when, after the press, the finger moves more than [`touchSlop`](../view-configuration/touchslop.md), and after that it is dispatched once for each move of the finger.

## Syntax

```
detector.addEventListener('pan', (event) => { })
```

## Event object

A [`GestureDetectorPanEvent`](../gesture-detector-pan-event.md), which carries four fields besides `type` and `target`:

**[`motionEvent`](../gesture-detector-event/motionevent.md)**

The touch event of this move. Its `type` is `'touchmove'`.

**[`downEvent`](../gesture-detector-pan-event/downevent.md)**

The touch event at the moment the finger was pressed down.

**[`deltaX`](../gesture-detector-pan-event/deltax.md)**, **[`deltaY`](../gesture-detector-pan-event/deltay.md)**

How far the finger has moved to the right and down from the previous `pan` to this one, in dp. The first `pan` is counted from the position of the press, so the `deltaX` of all the `pan` events added up is the horizontal distance the finger has traveled from the position of the press to the last `pan`.

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## When it is dispatched

- It starts being dispatched when, after the press, the finger moves more than `touchSlop` (8 dp on a Pixel 6), and after that once for each move received.
- There is no dedicated event for the end of a pan: if the finger is moving fast enough when it lifts, [`fling`](fling-event.md) is dispatched; to do something on the lift, listen to the view's [`touchend`](../view/touchend-event.md) and [`touchcancel`](../view/touchcancel-event.md).
- It is dispatched synchronously. It is only dispatched after the detector's [`view`](view.md) is put in an activity.

On a Pixel 6 (Android 17), sliding across 300 pixels in 305 milliseconds gives `down`, 26 `pan` events, and `fling`, in that order.

## Examples

Put the detector on a parent view that doesn't move, and move the child view inside it:

```js
const area = new FrameLayout();
const sticker = new TextView();
sticker.text = 'Drag me';
sticker.textSize = 24;
area.addView(sticker);

const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  sticker.translationX += e.deltaX;
  sticker.translationY += e.deltaY;
});
detector.view = area;
```

**Effect**: After `area` is put in an activity, dragging a finger on `area` moves `sticker` by the same distance as the finger.

`deltaX` and `deltaY` are measured relative to the view the detector is on. When the detector is on the view being moved, every time the view moves, the finger's position relative to it changes too, and the distance measured is wrong, so put it on a parent view that doesn't move.

## Corresponding Android API

`GestureDetector.OnGestureListener.onScroll(e1, e2, distanceX, distanceY)`. The name is changed to `pan`. Java's `distanceX` is the previous position minus this one, in pixels; `deltaX` is this position minus the previous one, in dp, so its sign is opposite to that of `distanceX`.

## See also

- [`GestureDetectorPanEvent`](../gesture-detector-pan-event.md)
- [`fling`](fling-event.md): the finger is moving fast when released
- [Responding to touch and gestures](../../guides/touch.md#panning-and-flinging)
