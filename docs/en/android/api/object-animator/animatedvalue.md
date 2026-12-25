---
type: reference
native: "android.animation.ValueAnimator#getAnimatedValue"
---

# `ObjectAnimator`: `animatedValue` property

The read-only **`animatedValue`** property is the value the animation is about to set on the target property, in that property's unit.

## Value

A number, or `null`.

- Readable: yes. Every read returns the system's value at that moment.
- Writable: no. Assigning to it throws `TypeError`.
- The unit is the same as in the [`propertyName`](propertyname.md) table: lengths are in dp, angles in degrees.
- It is `null` before the first playback starts (or before the first write to `currentPlayTime`).
- Lengths are computed in pixels by the system, so after converting back to dp the number may differ slightly from what you wrote. The value read back from the target property itself doesn't have this error: when a play ends, the property reads in JS as the number written in `values`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const box = new TextView();
  e.activity.contentView = box;

  const slide = new ObjectAnimator({ target: box, propertyName: 'translationX', values: [0, 40] });
  console.log(slide.animatedValue);
  slide.addEventListener('end', () => { console.log(slide.animatedValue, box.translationX); });
  slide.start();
});
```

**Result**: The console first prints `null`; after the animation finishes it prints a number near 40 and `40`.

## Corresponding Android API

`ValueAnimator.getAnimatedValue()`. Java returns pixels; in JS it is converted to the property's unit.

## See also

- [`animatedValue` of `ValueAnimator`](../value-animator/animatedvalue.md)
