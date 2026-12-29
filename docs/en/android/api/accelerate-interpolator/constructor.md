---
type: reference
native: "android.view.animation.AccelerateInterpolator#AccelerateInterpolator(float)"
---

# `AccelerateInterpolator()` constructor

The **`AccelerateInterpolator()`** constructor creates an [`AccelerateInterpolator`](../accelerate-interpolator.md).

## Syntax

```
new AccelerateInterpolator()
new AccelerateInterpolator({ factor })
```

### Parameters

**`options.factor`**

How steep the curve is: the curve is t<sup>2 × factor</sup>; the larger it is, the slower the start and the steeper the end. If omitted, it is `1`. Converted with `Number()`.

An options of `null`, or none at all, is treated as empty.

### Return value

A new `AccelerateInterpolator`.

### Exceptions

**`TypeError`**

- The argument is not an object, for example passing a number directly the Java way, `new AccelerateInterpolator(2)`: `Failed to construct 'AccelerateInterpolator': parameter 1 is not of type 'object'.`
- `factor` is not a finite number: `factor: expected a finite number, got "x"`.

## Examples

```js
const steep = new AccelerateInterpolator({ factor: 2 });
console.log(steep.getInterpolation(0.5));
```

**Result**: The console prints `0.0625`.

## Corresponding Android API

`new AccelerateInterpolator(float factor)`. Java passes `factor` by position; JS writes it in options, and passing it by position throws `TypeError`.

## See also

- [`AccelerateInterpolator`](../accelerate-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
