---
type: reference
native: "android.view.ViewConfiguration#getScaledMinimumScalingSpan"
---

# `ViewConfiguration`: `minimumScalingSpan` property

The read-only **`minimumScalingSpan`** property is how far apart two fingers have to be at least to count as scaling, in dp.

## Value

A number, in [dp](../units.md).

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is a value in a snapshot read from [`activity.viewConfiguration`](../activity/viewconfiguration.md) and doesn't change once read. Reading `activity.viewConfiguration` after the activity is destroyed gives the values as they were when it was destroyed.
- The system stores it in whole pixels, so after conversion to dp it can have a fractional part.
- On a Pixel 6 (Android 17) it is about `165.7`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e.activity.viewConfiguration.minimumScalingSpan.toFixed(1));
});
```

**Result**: On a Pixel 6 (Android 17) it prints `165.7`.

## Corresponding Android API

`ViewConfiguration.get(context).getScaledMinimumScalingSpan()`. Java returns pixels; here it is converted to dp.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [`ScaleGestureDetector`](../scale-gesture-detector.md)
- [`ScaleGestureEvent`: `currentSpan`](../scale-gesture-event/currentspan.md)
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
