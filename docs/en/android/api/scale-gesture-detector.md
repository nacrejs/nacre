---
type: reference
native: android.view.ScaleGestureDetector
---

# `ScaleGestureDetector`

**`ScaleGestureDetector`** detects pinch-to-zoom gestures by feeding [`MotionEvent`](motion-event.md) objects to `onTouchEvent(event)` and listening for `scalebegin`, `scale`, and `scaleend` events.

**Inheritance**: [`EventTarget`](event-target.md) → `ScaleGestureDetector`

## Constructor

```js
new ScaleGestureDetector(activity)
```

- `activity`: [`Activity`](activity.md). Required.

## Instance properties

| Property | Description |
| --- | --- |
| `isInProgress` <small>read-only</small> | Whether a scale gesture is currently active |
| `isQuickScaleEnabled` | Whether double-tap-and-drag quick scale is enabled |
| `isStylusScaleEnabled` | Whether stylus button scaling is enabled |
| `scaleFactor` <small>read-only</small> | Scaling factor since the previous scale event |
| `focusX` <small>read-only</small> | Focal point X coordinate (`px`) |
| `focusY` <small>read-only</small> | Focal point Y coordinate (`px`) |
| `currentSpan` <small>read-only</small> | Current span between pointers (`px`) |
| `previousSpan` <small>read-only</small> | Previous span between pointers (`px`) |
| `currentSpanX` <small>read-only</small> | Current horizontal span (`px`) |
| `currentSpanY` <small>read-only</small> | Current vertical span (`px`) |
| `previousSpanX` <small>read-only</small> | Previous horizontal span (`px`) |
| `previousSpanY` <small>read-only</small> | Previous vertical span (`px`) |
| `eventTime` <small>read-only</small> | Current gesture event timestamp (ms) |
| `timeDelta` <small>read-only</small> | Time delta since the previous event (ms) |

## Instance methods

Also inherits methods from [`EventTarget`](event-target.md).

| Method | Description |
| --- | --- |
| `onTouchEvent(event)` | Feeds a [`MotionEvent`](motion-event.md) to the detector and triggers scale callbacks |

## Events

| Event | Event class | Description |
| --- | --- | --- |
| `scalebegin` | [`ScaleGestureEvent`](scale-gesture-event.md) | Dispatched **synchronously** when scaling starts; `preventDefault()` rejects the gesture |
| `scale` | [`ScaleGestureEvent`](scale-gesture-event.md) | Dispatched **synchronously** during scaling; `preventDefault()` leaves previous span unaccepted |
| `scaleend` | [`ScaleGestureEvent`](scale-gesture-event.md) | Dispatched **synchronously** when scaling ends |

## Corresponding Android API

`android.view.ScaleGestureDetector`.

## See also

- [`ScaleGestureEvent`](scale-gesture-event.md)
- [`MotionEvent`](motion-event.md)
