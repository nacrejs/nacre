---
type: reference
native: "android.view.animation.OvershootInterpolator#OvershootInterpolator(float)"
---

# `OvershootInterpolator()` constructor

The **`OvershootInterpolator()`** constructor creates an [`OvershootInterpolator`](../overshoot-interpolator.md).

## Syntax

```
new OvershootInterpolator()
new OvershootInterpolator({ tension })
```

### Parameters

**`options.tension`**

How far it overshoots the end: 0 means no overshoot, and the larger it is, the further it overshoots. If omitted, it is `2`. Converted with `Number()`.

An options of `null`, or none at all, is treated as empty.

### Return value

A new `OvershootInterpolator`.

### Exceptions

**`TypeError`**

- The argument is not an object, for example passing a number directly the Java way, `new OvershootInterpolator(2)`: `Failed to construct 'OvershootInterpolator': parameter 1 is not of type 'object'.`
- `tension` is not a finite number: `Failed to construct 'OvershootInterpolator': expected a finite number, got "x"`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const badge = new TextView();
  badge.text = 'New';
  badge.scaleX = 0;
  badge.scaleY = 0;
  e.activity.contentView = badge;
  badge.animate({ scaleX: 1, scaleY: 1 }, { duration: 400, interpolator: new OvershootInterpolator({ tension: 3 }) });
});
```

**Effect**: After the activity appears, "New" grows from invisible, gets slightly larger than its original size, then shrinks back to the original size.

## Corresponding Android API

`new OvershootInterpolator(float tension)`. Java passes `tension` by position; JS writes it in options, and passing it by position throws `TypeError`.

## See also

- [`OvershootInterpolator`](../overshoot-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
