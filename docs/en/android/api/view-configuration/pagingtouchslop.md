---
type: reference
native: "android.view.ViewConfiguration#getScaledPagingTouchSlop"
---

# `ViewConfiguration`: `pagingTouchSlop` property

The read-only **`pagingTouchSlop`** property is how far a finger has to move to count as starting to turn a page, in dp.

## Value

A number, in [dp](../units.md).

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is a value in a snapshot read from [`activity.viewConfiguration`](../activity/viewconfiguration.md) and doesn't change once read. Reading `activity.viewConfiguration` after the activity is destroyed gives the values as they were when it was destroyed.
- It is twice [`touchSlop`](touchslop.md).
- On a Pixel 6 (Android 17) it is `16`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e.activity.viewConfiguration.pagingTouchSlop);
});
```

**Result**: On a Pixel 6 (Android 17) it prints `16`.

## Corresponding Android API

`ViewConfiguration.get(context).getScaledPagingTouchSlop()`. Java returns pixels; here it is converted to dp.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [`touchSlop`](touchslop.md)
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
