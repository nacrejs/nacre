---
type: reference
native: "android.animation.ObjectAnimator#setFloatValues"
---

# `ObjectAnimator`: `values` property

The **`values`** property is the values the target property passes through in order, in that property's unit.

## Value

An array of numbers, with at least one element.

- Readable: yes. You read back a frozen copy of the array you wrote; if you haven't written again, every read returns the same array.
- Writable: yes. It can be written at any time. A new value written during playback takes effect on the next play.
- Default: none; it must be given when constructing.
- The unit is the same as in the [`propertyName`](propertyname.md) table: lengths in `px`, angles in degrees, and `alpha` as a ratio from 0 to 1.
- Only one value: it animates from the property's current value to it.
- It accepts only numbers, not colors.

### Invalid values

- The same as [`values` of `ValueAnimator`](../value-animator/values.md#invalid-values): an empty array throws `RangeError`; not an array or a `NaN` throws `TypeError`.
- Colors: throws `TypeError`: `values: color strings are not accepted`.
- When `propertyName` is `'alpha'`, a number outside 0 to 1: throws `RangeError`: `values: alpha must be between 0 and 1`.
- In all of these cases the original value is kept.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const box = new TextView(e.activity);
  box.text = 'Fade halfway';
  e.activity.setContentView(box);

  const dim = new ObjectAnimator({ target: box, propertyName: 'alpha', values: [0.25], duration: 100 });
  dim.addEventListener('end', () => { console.log(box.alpha); });
  dim.start();
});
```

**Result**: `box` goes from its current opacity of 1 to 0.25, and then the console prints `0.25`.

## Corresponding Android API

`ObjectAnimator.setFloatValues(float…)`, `setIntValues(int…)`. Lengths are passed directly in native pixels (`px`).

## See also

- [`propertyName`](propertyname.md)
- [`animatedValue`](animatedvalue.md)
