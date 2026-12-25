---
type: reference
native: "android.view.ViewConfiguration#getAmbiguousGestureMultiplier"
---

# `ViewConfiguration`: `ambiguousGestureMultiplier` property

The read-only **`ambiguousGestureMultiplier`** property is the multiplier for the thresholds that judge a gesture when the intent of the gesture is ambiguous.

## Value

A number, with no unit.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is a value in a snapshot read from [`activity.viewConfiguration`](../activity/viewconfiguration.md) and doesn't change once read. Reading `activity.viewConfiguration` after the activity is destroyed gives the values as they were when it was destroyed.
- It is not less than 1.
- On a Pixel 6 (Android 17) it is `2`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e.activity.viewConfiguration.ambiguousGestureMultiplier);
});
```

**Result**: On a Pixel 6 (Android 17) it prints `2`.

## Corresponding Android API

`ViewConfiguration.get(context).getAmbiguousGestureMultiplier()`.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
