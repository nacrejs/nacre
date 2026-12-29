---
type: reference
native: "android.view.animation.AnticipateInterpolator#AnticipateInterpolator(float)"
---

# `AnticipateInterpolator()` constructor

The **`AnticipateInterpolator()`** constructor creates an [`AnticipateInterpolator`](../anticipate-interpolator.md).

## Syntax

```
new AnticipateInterpolator()
new AnticipateInterpolator({ tension })
```

### Parameters

**`options.tension`**

How far it pulls back: 0 means no pulling back, and the larger it is, the further it pulls back. If omitted, it is `2`. Converted with `Number()`.

An options of `null`, or none at all, is treated as empty.

### Return value

A new `AnticipateInterpolator`.

### Exceptions

**`TypeError`**

- The argument is not an object, for example passing a number directly the Java way, `new AnticipateInterpolator(2)`: `Failed to construct 'AnticipateInterpolator': parameter 1 is not of type 'object'.`
- `tension` is not a finite number: `tension: expected a finite number, got "x"`.

## Examples

```js
const windUp = new AnticipateInterpolator({ tension: 1 });
console.log(windUp.getInterpolation(0.25) < 0);
```

**Result**: The console prints `true`.

## Corresponding Android API

`new AnticipateInterpolator(float tension)`. Java passes `tension` by position; JS writes it in options, and passing it by position throws `TypeError`.

## See also

- [`AnticipateInterpolator`](../anticipate-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
