---
type: reference
native: android.view.GestureDetector.OnGestureListener
---

# `GestureDetectorEvent`

**`GestureDetectorEvent`** represents a gesture recognized by a [`GestureDetector`](gesture-detector.md), carrying the touch event at the moment it was recognized.

**Inheritance**: [`Event`](event.md) → `GestureDetectorEvent`

It has two subclasses that carry a few more fields: [`GestureDetectorPanEvent`](gesture-detector-pan-event.md) for pans and [`GestureDetectorFlingEvent`](gesture-detector-fling-event.md) for flings.

## Constructor

[`GestureDetectorEvent()`](gesture-detector-event/constructor.md)

Creates a `GestureDetectorEvent`. The runtime creates it itself when the detector dispatches an event; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out listeners.

## Instance properties

It also inherits the properties of [`Event`](event.md); the most used are `type` and `target`. The property in the table below is read-only, and assigning to it throws `TypeError`.

| Property | Description |
| --- | --- |
| [`motionEvent`](gesture-detector-event/motionevent.md) <small>read-only</small> | The touch event at the moment the gesture was recognized |

This property is on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get it. See [Events with fields](event.md#events-with-fields).

## Which events are this class

| Object | Events |
| --- | --- |
| [`GestureDetector`](gesture-detector.md) | [`down`](gesture-detector/down-event.md), [`showpress`](gesture-detector/showpress-event.md), [`singletapup`](gesture-detector/singletapup-event.md), [`longpress`](gesture-detector/longpress-event.md), [`singletapconfirmed`](gesture-detector/singletapconfirmed-event.md), [`doubletap`](gesture-detector/doubletap-event.md), [`doubletapevent`](gesture-detector/doubletapevent-event.md) |

[`pan`](gesture-detector/pan-event.md) is the subclass `GestureDetectorPanEvent` and [`fling`](gesture-detector/fling-event.md) is the subclass `GestureDetectorFlingEvent`; they are also instances of `GestureDetectorEvent`.

They can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## Examples

```js
const label = new TextView();
label.text = 'Press me';
const detector = new GestureDetector();
detector.addEventListener('down', (e) => {
  const touch = e.motionEvent;
  if (touch === null) return;
  console.log(touch.type, touch.pointers[0].x.toFixed(1));
});
detector.view = label;
```

**Effect**: After `label` is put in an activity, pressing a finger down prints `touchstart` and the position of the press (relative to the top-left corner of `label`, in dp) in the console.

## Corresponding Android API

The `MotionEvent` parameter received by the callbacks of `GestureDetector.OnGestureListener` and `OnDoubleTapListener` is, here, `motionEvent` on the event object.

## See also

- [`GestureDetector`](gesture-detector.md): the detector that dispatches these events
- [`MotionEvent`](motion-event.md): the type of `motionEvent`
