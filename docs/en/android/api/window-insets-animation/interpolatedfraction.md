---
type: reference
native: "android.view.WindowInsetsAnimation#getInterpolatedFraction"
---

# `WindowInsetsAnimation`: `interpolatedFraction` property

The read-only **`interpolatedFraction`** property is how far this animation has gone by the system's speed curve, from 0 to 1. When the keyboard pops up, where the insets of this frame lie between the bounds is calculated from it.

## Value

A number between 0 and 1, without a unit.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Updated to the value of that moment before each event is dispatched. If you hold the animation object and read it elsewhere, you get the value at the most recent event.
- On a Pixel 6 (Android 17, Gboard), when the keyboard pops up, it is 0 at `prepare` and `start`, and never decreases in any frame after that.
- When the keyboard pops up, `ime.bottom` in every frame equals `lowerBound.bottom + (upperBound.bottom − lowerBound.bottom) × interpolatedFraction`, within 1 dp: the system rounds to whole pixels. To get the insets of this frame, read the event's `windowInsets` directly.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    const insets = ev.windowInsets;
    if (insets === null) return;
    for (const animation of ev.animations) {
      console.log(animation.interpolatedFraction.toFixed(2), insets.ime.bottom.toFixed(1));
    }
  });
});
```

**Result**: On a Pixel 6 (Gboard), tap the input field to bring up the keyboard, and two numbers are printed per frame: the first grows from 0 to 1, and the second grows from 0 to 346.3, about the first times 346.29.

## Corresponding Android API

`WindowInsetsAnimation.getInterpolatedFraction()`.

## See also

- [`fraction`](fraction.md): how far it has gone by time
- [`lowerBound`](lowerbound.md), [`upperBound`](upperbound.md)
