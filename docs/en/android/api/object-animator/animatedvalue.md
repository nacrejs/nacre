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
- The unit is the same as in the [`propertyName`](propertyname.md) table: lengths are in `px`, angles in degrees.
- It is `null` before the first playback starts (or before the first write to `currentPlayTime`).
- Floating-point properties are computed as 32-bit floats, so the read value may have a tiny floating-point rounding difference.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const box = new TextView(e.activity);
  e.activity.setContentView(box);

  const slide = new ObjectAnimator({ target: box, propertyName: 'translationX', values: [0, 80] });
  console.log(slide.animatedValue);
  slide.addEventListener('end', () => { console.log(slide.animatedValue, box.translationX); });
  slide.start();
});
```

**Result**: The console first prints `null`; after the animation finishes it prints a number near `80` and `80`.

## Corresponding Android API

`ValueAnimator.getAnimatedValue()`.

## See also

- [`animatedValue` of `ValueAnimator`](../value-animator/animatedvalue.md)
