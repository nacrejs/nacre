---
type: reference
native: "android.animation.ValueAnimator#setValues"
---

# `ValueAnimator`: `values` property

The **`values`** property is the values the animation passes through in order: it starts at the first value, goes through the middle values in order, and stops at the last value.

## Value

An array of numbers, or an array of [color](../colors.md) strings, with at least one element.

- Readable: yes. You read back a frozen copy of the array you wrote, with the same elements in the same order; if you haven't written again, every read returns the same array.
- Writable: yes. It can be written at any time; the animator doesn't need to be in an activity. Changing the original array after writing it doesn't change the property.
- Default: none; it must be given when constructing.
- All numbers: a number animation, and [`animatedValue`](animatedvalue.md) reads as a number.
- All color strings: a color animation, which fades through the color components, and `animatedValue` reads as a string in the form `'#rrggbb'` or `'#rrggbbaa'`. For how to write colors, see [Colors](../colors.md).
- With two or more values, the duration of one pass is divided equally among the segments between adjacent values.
- For [`ObjectAnimator`](../object-animator/values.md) with only one value, it starts from the property's current value.
- A new value written during playback takes effect on the next play.

### Invalid values

- An empty array: throws `RangeError`: `values: at least 1 value is required, got 0`.
- Not an array: throws `TypeError`, for example `values: expected an array, got 5`.
- Numbers and strings mixed: throws `TypeError`: `values: values must be all numbers or all colors`.
- A number that is `NaN` or `Infinity`: throws `TypeError`, for example `values: expected a finite number, got NaN`.
- A wrong color: doesn't throw. The console prints a warning, for example `[Nacre] values: "nope" is not a valid color, ignored`.
- In all of these cases the original value is kept.

## Examples

```js
const steps = new ValueAnimator({ values: [0, 100] });
steps.values = [0, 30, 100];
console.log(steps.values.join(', '), Object.isFrozen(steps.values));
```

**Result**: The console prints `0, 30, 100 true`.

```js
const fade = new ValueAnimator({ values: ['#000000', 'rgb(255, 255, 255)'], interpolator: new LinearInterpolator() });
fade.currentPlayTime = 300;
console.log(fade.values[1], fade.animatedValue);
```

**Result**: The console prints `rgb(255, 255, 255) #ffffff`. The color reads back as written, and `animatedValue` is the normalized form.

## Corresponding Android API

`ValueAnimator.setFloatValues()`, `setIntValues()`, `setObjectValues()` and `setEvaluator(new ArgbEvaluator())`. In JS there is only this one property: an array of numbers is a number animation, and an array of color strings is a color animation. An integer animation is just a number animation; if you need integers, take them yourself with `Math.round()`.

## See also

- [`animatedValue`](animatedvalue.md): the current value
- [Colors](../colors.md): how to write colors
