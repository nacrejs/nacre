---
type: reference
native: "android.view.animation.PathInterpolator#PathInterpolator(float, float, float, float)"
---

# `PathInterpolator()` constructor

The **`PathInterpolator()`** constructor creates a [`PathInterpolator`](../path-interpolator.md).

## Syntax

```
new PathInterpolator({ x1, y1, x2, y2 })
```

### Parameters

**`options.x1`**, **`options.y1`**

Required. The first control point. `x1` is between 0 and 1.

**`options.x2`**, **`options.y2`**

Required. The second control point. `x2` is between 0 and 1.

All four members are converted with `Number()`.

### Return value

A new `PathInterpolator`.

### Exceptions

**`TypeError`**

- No argument is passed: `Failed to construct 'PathInterpolator': 1 argument required, but only 0 present.`
- The argument is not an object, for example four numbers passed the Java way: `Failed to construct 'PathInterpolator': parameter 1 is not of type 'object'.`
- A member is missing or not a finite number: for example `x1: expected a finite number, got "x"`.

**`RangeError`**

- `x1` or `x2` is not between 0 and 1: `PathInterpolator: x1 and x2 must be between 0 and 1`.

## Examples

```js
const springy = new PathInterpolator({ x1: 0.3, y1: 1.6, x2: 0.6, y2: 1.2 });
console.log(springy.getInterpolation(0.5) > 1);
```

**Result**: The console prints `true`: `y1` and `y2` are greater than 1, so the curve overshoots the end midway.

## Corresponding Android API

`new PathInterpolator(float controlX1, float controlY1, float controlX2, float controlY2)`. Java passes the four numbers by position; in JS they go in options, and passing them by position throws `TypeError`.

## See also

- [`PathInterpolator`](../path-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
