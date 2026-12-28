---
type: reference
native: "android.view.animation.DecelerateInterpolator#DecelerateInterpolator(float)"
---

# `DecelerateInterpolator()` constructor

The **`DecelerateInterpolator()`** constructor creates a [`DecelerateInterpolator`](../decelerate-interpolator.md).

## Syntax

```
new DecelerateInterpolator()
new DecelerateInterpolator({ factor })
```

### Parameters

**`options.factor`**

How steep the curve is: the curve is 1 − (1 − t)<sup>2 × factor</sup>; the larger it is, the faster the start and the gentler the stop at the end. If omitted, it is `1`. Converted with `Number()`.

An options of `null`, or none at all, is treated as empty.

### Return value

A new `DecelerateInterpolator`.

### Exceptions

**`TypeError`**

- The argument is not an object, for example passing a number directly the Java way, `new DecelerateInterpolator(2)`: `Failed to construct 'DecelerateInterpolator': parameter 1 is not of type 'object'.`
- `factor` is not a finite number: `factor: expected a finite number, got "x"`.

## Examples

```js
const settle = new DecelerateInterpolator({ factor: 1.5 });
const enter = new ValueAnimator({ values: [80, 0], duration: 250, interpolator: settle });
console.log(enter.interpolator === settle);
```

**Result**: The console prints `true`.

## Corresponding Android API

`new DecelerateInterpolator(float factor)`. Java passes `factor` by position; JS writes it in options, and passing it by position throws `TypeError`.

## See also

- [`DecelerateInterpolator`](../decelerate-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
