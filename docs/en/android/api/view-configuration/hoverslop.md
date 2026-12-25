---
type: reference
native: "android.view.ViewConfiguration#getScaledHoverSlop"
---

# `ViewConfiguration`: `hoverSlop` property

The read-only **`hoverSlop`** property is how far a hovering pointer has to move to count as moving, in dp. Hovering is a stylus or mouse pointer moving above the screen without touching it.

## Value

A number, in [dp](../units.md).

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is a value in a snapshot read from [`activity.viewConfiguration`](../activity/viewconfiguration.md) and doesn't change once read. Reading `activity.viewConfiguration` after the activity is destroyed gives the values as they were when it was destroyed.
- It is not less than `0`.
- The system stores it in whole pixels, so after conversion to dp it can have a fractional part.
- On a Pixel 6 (Android 17) it is about `4.19`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e.activity.viewConfiguration.hoverSlop.toFixed(2));
});
```

**Result**: On a Pixel 6 (Android 17) it prints `4.19`.

## Corresponding Android API

`ViewConfiguration.get(context).getScaledHoverSlop()`. Java returns pixels; here it is converted to dp.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
