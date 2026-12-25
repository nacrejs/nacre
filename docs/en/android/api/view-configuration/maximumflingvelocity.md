---
type: reference
native: "android.view.ViewConfiguration#getScaledMaximumFlingVelocity"
---

# `ViewConfiguration`: `maximumFlingVelocity` property

The read-only **`maximumFlingVelocity`** property is the maximum velocity of a fling, in dp/s.

## Value

A number, in [dp/s](../units.md#speed-dp-per-second).

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It is a value in a snapshot read from [`activity.viewConfiguration`](../activity/viewconfiguration.md) and doesn't change once read. Reading `activity.viewConfiguration` after the activity is destroyed gives the values as they were when it was destroyed.
- When you compute velocity yourself with a [`VelocityTracker`](../velocity-tracker.md), pass it as the `maxVelocity` of [`getVelocity()`](../velocity-tracker/getvelocity.md), and the velocity you read won't exceed the system's upper limit.
- On a Pixel 6 (Android 17) it is `8000`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const panel = new TextView();
  panel.text = 'Swipe';
  e.activity.contentView = panel;
  const tracker = new VelocityTracker();
  panel.addEventListener('touchstart', (t) => tracker.addMovement(t));
  panel.addEventListener('touchmove', (t) => tracker.addMovement(t));
  panel.addEventListener('touchend', (t) => {
    tracker.addMovement(t);
    const v = tracker.getVelocity({ maxVelocity: e.activity.viewConfiguration.maximumFlingVelocity });
    if (v !== null) console.log(v.x.toFixed(0), v.y.toFixed(0));
  });
});
```

**Effect**: After swiping on `panel` and releasing, the console prints the velocity at release, in dp/s, and in each direction it doesn't exceed `maximumFlingVelocity`.

## Corresponding Android API

`ViewConfiguration.get(context).getScaledMaximumFlingVelocity()`. Java returns pixels per second; here it is converted to dp/s.

## See also

- [`ViewConfiguration`](../view-configuration.md)
- [`minimumFlingVelocity`](minimumflingvelocity.md)
- [`VelocityTracker`: `getVelocity()`](../velocity-tracker/getvelocity.md)
- [Responding to touch and gestures](../../guides/touch.md#using-the-systems-thresholds)
