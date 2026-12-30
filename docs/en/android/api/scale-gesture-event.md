---
type: reference
native: android.view.ScaleGestureDetector
---

# `ScaleGestureEvent`

**`ScaleGestureEvent`** is the event object dispatched by [`ScaleGestureDetector`](scale-gesture-detector.md) for `scalebegin`, `scale`, and `scaleend`.

**Inheritance**: [`Event`](event.md) → `ScaleGestureEvent`

## Constructor

```js
new ScaleGestureEvent(type, init?)
```

## Instance properties

Also inherits properties from [`Event`](event.md). All properties below are read-only:

| Property | Description |
| --- | --- |
| `scaleFactor` | Scale multiplier relative to the previous event |
| `focusX` | Focal X coordinate (`px`) |
| `focusY` | Focal Y coordinate (`px`) |
| `currentSpan` | Current span (`px`) |
| `previousSpan` | Previous span (`px`) |
| `currentSpanX` | Current X span (`px`) |
| `currentSpanY` | Current Y span (`px`) |
| `previousSpanX` | Previous X span (`px`) |
| `previousSpanY` | Previous Y span (`px`) |
| `eventTime` | Event timestamp (ms) |
| `timeDelta` | Time delta since previous event (ms) |
| `isInProgress` | Whether scaling is in progress |

## Corresponding Android API

`android.view.ScaleGestureDetector.OnScaleGestureListener`.

## See also

- [`ScaleGestureDetector`](scale-gesture-detector.md)
