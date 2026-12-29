---
type: reference
native: "android.animation.ObjectAnimator#ObjectAnimator()"
---

# `ObjectAnimator()` constructor

The **`ObjectAnimator()`** constructor creates an [`ObjectAnimator`](../object-animator.md) from an options object.

## Syntax

```
new ObjectAnimator({ target, propertyName, values })
new ObjectAnimator({ target, propertyName, values, duration, startDelay, interpolator, repeatCount, repeatMode, autoCancel })
```

### Parameters

Every member of options is also a property of the same name; for the values, defaults and effects, see the property pages. A member whose value is `undefined` is treated as not written.

**`options.target`**

Required. The view to change. It can be a free view, but must be put in an activity before playback starts. See [`target`](target.md).

**`options.propertyName`**

Required. The name of the property to change; see the table in [`propertyName`](propertyname.md).

**`options.values`**

Required. The values to pass through in order, at least one, all numbers, in the property's unit: lengths in `px`, angles in degrees, and `alpha` from 0 to 1. With only one value, it animates from the property's current value to it. See [`values`](values.md).

**`options.autoCancel`**

Whether to cancel other `ObjectAnimator`s that are playing on the same view and the same property when playback starts. Converted with `Boolean()`. If omitted, it is `false`. See [`autoCancel`](autocancel.md).

**`options.duration`**, **`options.startDelay`**, **`options.interpolator`**, **`options.repeatCount`**, **`options.repeatMode`**

The same as in [`ValueAnimator()`](../value-animator/constructor.md).

### Return value

A new `ObjectAnimator` that hasn't started playing.

### Exceptions

Every error message starts with `Failed to construct 'ObjectAnimator': `; only the second half is written below. The errors for common options (`duration`, `startDelay`, `repeatCount`, `repeatMode`, `interpolator`) from `ValueAnimator()` apply here too.

**`TypeError`**

- `target` is missing or not a view: `target must be a View, got Object`.
- `propertyName` is missing or not in the table: `propertyName must be one of: alpha / translationX / translationY / translationZ / scaleX / scaleY / rotation / rotationX / rotationY / elevation / scrollX / scrollY`.
- `values` are colors: `color strings are not accepted`.
- `values` is not an array or contains a non-finite number: `values must be an array` / `values[0] must be a finite number`.

**`RangeError`**

- `values` is an empty array: `values must not be empty`.
- `propertyName` is `'alpha'` and `values` has a number outside 0 to 1: `alpha must be between 0 and 1`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const card = new TextView(e.activity);
  const fadeOut = new ObjectAnimator({ target: card, propertyName: 'alpha', values: [1, 0], duration: 250 });
  console.log(fadeOut.target === card, fadeOut.propertyName, fadeOut.autoCancel);
});
```

**Result**: The console prints `true alpha false`. `card` is still free; creating the animator doesn't require it to be in an activity, but you can only `start()` after it is put in one.

## Corresponding Android API

`ObjectAnimator.ofFloat(target, propertyName, values…)`, `ofInt()` and a series of setters. In JS it is always `new` with options.

## See also

- [`ObjectAnimator`](../object-animator.md)
- [`ValueAnimator()`](../value-animator/constructor.md)
