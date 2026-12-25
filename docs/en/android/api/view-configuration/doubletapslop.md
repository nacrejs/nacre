---
type: reference
native: "android.view.ViewConfiguration#getScaledDoubleTapSlop"
---

# `ViewConfiguration`: `doubleTapSlop` property

The read-only **`doubleTapSlop`** property is the farthest apart the positions of two taps can be and still count as a double tap, in dp.

## Value

A number, in [dp](../units.md).

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is a value in a snapshot read from [`activity.viewConfiguration`](../activity/viewconfiguration.md) and doesn't change once read. Reading `activity.viewConfiguration` after the activity is destroyed gives the values as they were when it was destroyed.
- The system stores it in whole pixels, so after conversion to dp it can have a fractional part.
- On a Pixel 6 (Android 17) it is about `100.19`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e.activity.viewConfiguration.doubleTapSlop.toFixed(2));
});
```

**Result**: On a Pixel 6 (Android 17) it prints `100.19`.

## Corresponding Android API

`ViewConfiguration.get(context).getScaledDoubleTapSlop()`. Java returns pixels; here it is converted to dp.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [`ViewConfiguration.doubleTapTimeout`](doubletaptimeout.md): the longest gap between two taps
- [`GestureDetector`: `doubletap` event](../gesture-detector/doubletap-event.md)
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
