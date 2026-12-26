---
type: reference
native: android.view.ScaleGestureDetector
---

# `ScaleGestureEvent`

**`ScaleGestureEvent`** represents one step of a scale gesture: where the center of the two fingers is, how far apart they are, and how much it has been enlarged or reduced compared with the previous step.

All three events of a [`ScaleGestureDetector`](scale-gesture-detector.md) are it. The values are the values on the detector when this step was dispatched, and lengths are in [dp](units.md).

**Inheritance**: [`Event`](event.md) → `ScaleGestureEvent`

## Constructor

[`ScaleGestureEvent()`](scale-gesture-event/constructor.md)

Creates a `ScaleGestureEvent`. The runtime creates it itself when the detector dispatches an event; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out listeners.

## Instance properties

It also inherits the properties of [`Event`](event.md); the most used are `type` and `target`. The properties in the table below are all read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`scaleFactor`](scale-gesture-event/scalefactor.md) <small>read-only</small> | The scale factor compared with the previous step; greater than 1 is enlarging |
| [`focusX`](scale-gesture-event/focusx.md) <small>read-only</small> | The x coordinate of the center of the gesture, relative to the view, in dp |
| [`focusY`](scale-gesture-event/focusy.md) <small>read-only</small> | The y coordinate of the center of the gesture, relative to the view, in dp |
| [`currentSpan`](scale-gesture-event/currentspan.md) <small>read-only</small> | How far apart the two fingers are now, in dp |
| [`currentSpanX`](scale-gesture-event/currentspanx.md) <small>read-only</small> | How far apart the two fingers are now in the horizontal direction, in dp |
| [`currentSpanY`](scale-gesture-event/currentspany.md) <small>read-only</small> | How far apart the two fingers are now in the vertical direction, in dp |
| [`previousSpan`](scale-gesture-event/previousspan.md) <small>read-only</small> | How far apart the two fingers were in the previous step, in dp |
| [`previousSpanX`](scale-gesture-event/previousspanx.md) <small>read-only</small> | How far apart they were in the previous step in the horizontal direction, in dp |
| [`previousSpanY`](scale-gesture-event/previousspany.md) <small>read-only</small> | How far apart they were in the previous step in the vertical direction, in dp |
| [`timeDelta`](scale-gesture-event/timedelta.md) <small>read-only</small> | How many milliseconds have passed since the previous step |
| [`eventTime`](scale-gesture-event/eventtime.md) <small>read-only</small> | The time of this step, in milliseconds |

These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Which events are this class

| Object | Events |
| --- | --- |
| [`ScaleGestureDetector`](scale-gesture-detector.md) | [`scalebegin`](scale-gesture-detector/scalebegin-event.md), [`scale`](scale-gesture-detector/scale-event.md), [`scaleend`](scale-gesture-detector/scaleend-event.md) |

They can be canceled: `cancelable` is `true`, and calling `preventDefault()` cancels the host view's default pressed state and clicks for the ongoing gesture.

## Examples

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.addEventListener('scale', (e) => {
  console.log(e.scaleFactor.toFixed(3), e.focusX.toFixed(1), e.focusY.toFixed(1));
});
scaler.view = area;
```

**Effect**: After `area` is put in an activity, each step of a scale prints the factor of that step and the position of the center of the gesture. Measured on a Pixel 6 (Android 17) with the one-finger quick scale (tap once, hold the second tap and drag down), the factors are all greater than 1 and the center is at the position of the press.

## Corresponding Android API

The readings of `ScaleGestureDetector` such as `getScaleFactor()`, `getFocusX()` and `getCurrentSpan()` are read from the detector inside the callback. Here they are the values when this step was dispatched, put on the event object, with lengths converted from pixels to dp.

## See also

- [`ScaleGestureDetector`](scale-gesture-detector.md): the detector that dispatches these events
