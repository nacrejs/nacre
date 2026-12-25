---
type: reference
native: "android.view.ViewConfiguration#getScaledMinimumFlingVelocity"
---

# `ViewConfiguration`: `minimumFlingVelocity` property

The read-only **`minimumFlingVelocity`** property is how fast a finger has to be moving at least when released to count as a fling, in dp/s.

## Value

A number, in [dp/s](../units.md#speed-dp-per-second).

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is a value in a snapshot read from [`activity.viewConfiguration`](../activity/viewconfiguration.md) and doesn't change once read. Reading `activity.viewConfiguration` after the activity is destroyed gives the values as they were when it was destroyed.
- The [`GestureDetector`](../gesture-detector.md) uses it to judge whether a release counts as a [`fling`](../gesture-detector/fling-event.md).
- The system stores it in whole pixels, so after conversion to dp it can have a fractional part.
- On a Pixel 6 (Android 17) it is about `49.9`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const list = new TextView();
  list.text = 'Fling';
  e.activity.contentView = list;
  const tracker = new VelocityTracker();
  list.addEventListener('touchstart', (t) => tracker.addMovement(t));
  list.addEventListener('touchmove', (t) => tracker.addMovement(t));
  list.addEventListener('touchend', (t) => {
    tracker.addMovement(t);
    const v = tracker.getVelocity();
    if (v === null) return;
    const speed = Math.max(Math.abs(v.x), Math.abs(v.y));
    console.log(speed > e.activity.viewConfiguration.minimumFlingVelocity ? 'Flung' : 'Just released');
  });
});
```

**Effect**: Dragging on `list`, stopping and then releasing prints `Just released`; swiping across quickly and releasing prints `Flung`.

## Corresponding Android API

`ViewConfiguration.get(context).getScaledMinimumFlingVelocity()`. Java returns pixels per second; here it is converted to dp/s.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [`maximumFlingVelocity`](maximumflingvelocity.md)
- [`VelocityTracker`](../velocity-tracker.md)
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
