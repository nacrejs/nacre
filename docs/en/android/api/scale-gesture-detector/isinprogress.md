---
type: reference
native: "android.view.ScaleGestureDetector#isInProgress"
---

# `ScaleGestureDetector`: `isInProgress` property

The read-only **`isInProgress`** property says whether the detector is scaling right now: it is `true` between [`scalebegin`](scalebegin-event.md) and [`scaleend`](scaleend-event.md).

## Value

A boolean, or `null`.

- Readable: yes. Each read asks the system, and what you read is the state at this moment.
- Writable: no. Assigning to it throws `TypeError`.
- When [`view`](view.md) is `null`, or the view isn't on an activity, the detector isn't working, and it is `null`.
- When the view is on an activity and no scale is in progress, it is `false`.
- While a scale is in progress, it is `true`.
- Events are dispatched on the next turn, and when the `scale` callback runs, the scale may already have ended, in which case you read `false`.

Measured on a Pixel 6 (Android 17): it is `false` when the view is attached, `false` after a quick scale ends, `null` when the view is taken out, and `false` again when it is put back.

## Examples

```js
const area = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.view = area;
console.log(scaler.isInProgress);
```

**Result**: The console prints `null`: `area` hasn't been put in an activity yet. Reading it after `area` is put in an activity gives `false`.

## Corresponding Android API

`ScaleGestureDetector.isInProgress()`. When the detector isn't working, here it is `null`.

## See also

- [`scalebegin`](scalebegin-event.md), [`scaleend`](scaleend-event.md)
