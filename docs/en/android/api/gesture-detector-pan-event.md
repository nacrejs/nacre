---
type: reference
native: android.view.GestureDetector.OnGestureListener
---

# `GestureDetectorPanEvent`

**`GestureDetectorPanEvent`** represents one step of a pan: how far the finger has moved from the previous [`pan`](gesture-detector/pan-event.md) to this one, and the touch event at the moment of the press.

**Inheritance**: [`Event`](event.md) → [`GestureDetectorEvent`](gesture-detector-event.md) → `GestureDetectorPanEvent`

## Constructor

[`GestureDetectorPanEvent()`](gesture-detector-pan-event/constructor.md)

Creates a `GestureDetectorPanEvent`. The runtime creates it itself when the detector dispatches `pan`; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out listeners.

## Instance properties

It also inherits [`motionEvent`](gesture-detector-event/motionevent.md) from [`GestureDetectorEvent`](gesture-detector-event.md) (the touch event of this move) and the properties of [`Event`](event.md). The properties in the table below are all read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`downEvent`](gesture-detector-pan-event/downevent.md) <small>read-only</small> | The touch event at the moment the finger was pressed down |
| [`deltaX`](gesture-detector-pan-event/deltax.md) <small>read-only</small> | How far the finger has moved to the right from the previous `pan` to this one, in dp |
| [`deltaY`](gesture-detector-pan-event/deltay.md) <small>read-only</small> | How far the finger has moved down from the previous `pan` to this one, in dp |

These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Which events are this class

| Object | Events |
| --- | --- |
| [`GestureDetector`](gesture-detector.md) | [`pan`](gesture-detector/pan-event.md) |

It can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## Examples

```js
const area = new FrameLayout();
const card = new TextView();
card.text = 'Drag me';
area.addView(card);

const detector = new GestureDetector();
detector.addEventListener('pan', (e) => {
  card.translationX += e.deltaX;
  card.translationY += e.deltaY;
});
detector.view = area;
```

**Effect**: After `area` is put in an activity, dragging a finger on `area` moves `card` by the same distance as the finger.

## Corresponding Android API

`GestureDetector.OnGestureListener.onScroll(e1, e2, distanceX, distanceY)`. `e1` is `downEvent` and `e2` is `motionEvent`. Java's `distanceX` is the previous position minus this one, in pixels; `deltaX` is this position minus the previous one, in dp. It points the same way as the finger, so its sign is opposite to that of `distanceX`.

## See also

- [`pan`](gesture-detector/pan-event.md) event
- [`GestureDetectorFlingEvent`](gesture-detector-fling-event.md): the velocity at the moment of lifting
