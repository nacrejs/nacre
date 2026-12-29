---
type: reference
native: "android.view.animation.AnticipateOvershootInterpolator#AnticipateOvershootInterpolator(float, float)"
---

# `AnticipateOvershootInterpolator()` constructor

The **`AnticipateOvershootInterpolator()`** constructor creates an [`AnticipateOvershootInterpolator`](../anticipate-overshoot-interpolator.md).

## Syntax

```
new AnticipateOvershootInterpolator()
new AnticipateOvershootInterpolator({ tension, extraTension })
```

### Parameters

**`options.tension`**

How far it pulls back and overshoots. If omitted, it is `2`. Converted with `Number()`.

**`options.extraTension`**

A multiplier applied to `tension`. If omitted, it is `1.5`. Converted with `Number()`.

Passing `null` or omitting options is treated as empty.

### Return value

A new `AnticipateOvershootInterpolator`.

### Exceptions

**`TypeError`**

- The argument is not an object, for example `new AnticipateOvershootInterpolator(2, 1.5)` written the Java way: `Failed to construct 'AnticipateOvershootInterpolator': parameter 1 is not of type 'object'.`
- `tension` or `extraTension` is not a finite number: `tension: expected a finite number, got "x"`.

## Examples

```js
const a = new AnticipateOvershootInterpolator({ tension: 2 });
const b = new AnticipateOvershootInterpolator();
console.log(a.getInterpolation(0.3) === b.getInterpolation(0.3));
```

**Result**: The console prints `true`: when only `tension` is given, `extraTension` uses the default 1.5.

## Corresponding Android API

`new AnticipateOvershootInterpolator(float tension, float extraTension)`. Java passes them by position; in JS they go in options, and passing them by position throws `TypeError`.

## See also

- [`AnticipateOvershootInterpolator`](../anticipate-overshoot-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
