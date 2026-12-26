---
type: reference
native: android.view.MotionEvent
status: partial
---

# `MotionEvent`

A **`MotionEvent`** represents one touch: which fingers are on the screen at this moment, where each is, how hard each presses, which one has just been pressed down or just lifted, and the time it happened.

It is the event object of the four view events [`touchstart`](view/touchstart-event.md), [`touchmove`](view/touchmove-event.md), [`touchend`](view/touchend-event.md) and [`touchcancel`](view/touchcancel-event.md). When a [`GestureDetector`](gesture-detector.md) recognizes a gesture, the [`motionEvent`](gesture-detector-event/motionevent.md) on the event is also one, and so is [`motionEvent`](touch-intercept-event/motionevent.md) when a [`ViewGroup`](view-group.md) dispatches [`touchintercept`](view-group/touchintercept-event.md).

Positions and lengths are in [dp](units.md). Times are in milliseconds, on the same clock as `performance.now()`, so they can be subtracted directly.

**Inheritance**: [`Event`](event.md) → `MotionEvent`

For how to use touch events to follow a finger and compute velocity, see the guide [Responding to touch and gestures](../guides/touch.md).

## Constructor

[`MotionEvent()`](motion-event/constructor.md)

Creates a `MotionEvent`. The runtime creates it itself when the system dispatches a touch event; app code uses it to make up touch data to hand to a [`VelocityTracker`](velocity-tracker.md), or to dispatch with [`dispatchEvent()`](event-target/dispatchevent.md) to try out listeners.

## Instance properties

It also inherits the properties of [`Event`](event.md); the most used are `type` and `target`. The properties in the table below are all read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`pointers`](motion-event/pointers.md) <small>read-only</small> | Every finger on the screen: position, pressure, contact area, id |
| [`actionIndex`](motion-event/actionindex.md) <small>read-only</small> | The index in `pointers` of the finger that has just been pressed down or just lifted |
| [`downTime`](motion-event/downtime.md) <small>read-only</small> | The time the first finger was pressed down, in milliseconds |
| [`eventTime`](motion-event/eventtime.md) <small>read-only</small> | The time of this event, in milliseconds |
| [`history`](motion-event/history.md) <small>read-only</small> | The samples accumulated since the previous event |

These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Which events are this class

| Object | Events |
| --- | --- |
| [`View`](view.md) | [`touchstart`](view/touchstart-event.md), [`touchmove`](view/touchmove-event.md), [`touchend`](view/touchend-event.md), [`touchcancel`](view/touchcancel-event.md) |

Cancelable: `cancelable` is `true`, and calling `preventDefault()` in a synchronous touch listener suppresses the view's own default touch handling (pressed state, `click`, `longclick`). To control parent interception dynamically, use [`requestDisallowInterceptTouchEvent()`](view/requestdisallowintercepttouchevent.md) or [`disallowsParentIntercept`](view/disallowsparentintercept.md).

## Examples

### Printing the position of a finger

Start from a blank app, and print the position of a finger when it is pressed and moves on the activity.

```js
application.addEventListener('activitycreate', (e) => {
  const pad = new TextView();
  pad.text = 'Press and move here';
  pad.textSize = 20;

  pad.addEventListener('touchstart', (ev) => {
    const p = ev.pointers[0];
    console.log('Pressed', p.x.toFixed(1), p.y.toFixed(1));
  });
  pad.addEventListener('touchmove', (ev) => {
    const p = ev.pointers[0];
    console.log('Moved', p.x.toFixed(1), p.y.toFixed(1));
  });
  pad.addEventListener('touchend', (ev) => {
    console.log('Lifted, pressed for', Math.round(ev.eventTime - ev.downTime), 'ms');
  });

  e.activity.contentView = pad;
});
```

**Effect**

- When a finger is pressed down, the console prints the position of the press: relative to the top-left corner of `pad`, in dp. `pad` fills the whole activity.
- When the finger moves, the new position is printed; when it lifts, how long it was pressed is printed.

## Corresponding Android API

Java receives all touches in an `OnTouchListener` and uses `getActionMasked()` to tell which kind; in JS there are four events.

| Java | JS |
| --- | --- |
| `ACTION_DOWN`, `ACTION_POINTER_DOWN` | `touchstart` event |
| `ACTION_MOVE` | `touchmove` event |
| `ACTION_UP`, `ACTION_POINTER_UP` | `touchend` event |
| `ACTION_CANCEL` | `touchcancel` event |
| `event.getPointerCount()` | `event.pointers.length` |
| `event.getX(i)`, `getY(i)` | `event.pointers[i].x`, `.y` (dp, not pixels) |
| `event.getRawX(i)`, `getRawY(i)` | `event.pointers[i].screenX`, `.screenY` (dp) |
| `event.getPointerId(i)` | `event.pointers[i].id` |
| `event.getActionIndex()` | `event.actionIndex` (`null` on `touchmove` and `touchcancel`) |
| `event.getDownTime()`, `getEventTime()` | `event.downTime`, `event.eventTime` (the same clock as `performance.now()`) |
| `event.getHistoricalX(i, h)` | `event.history[h].pointers[i].x` |
| `MotionEvent.obtain(…)` | `new MotionEvent(type, init)` |

## See also

- [Responding to touch and gestures](../guides/touch.md): taps, following a finger, gestures, velocity
- [`VelocityTracker`](velocity-tracker.md): compute velocity from touch events
- [`GestureDetector`](gesture-detector.md): recognizes taps, double taps, pans and flings
- [Units](units.md): dp and milliseconds
