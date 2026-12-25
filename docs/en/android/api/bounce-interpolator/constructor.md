---
type: reference
native: "android.view.animation.BounceInterpolator#BounceInterpolator()"
---

# `BounceInterpolator()` constructor

The **`BounceInterpolator()`** constructor creates a [`BounceInterpolator`](../bounce-interpolator.md).

## Syntax

```
new BounceInterpolator()
```

### Parameters

None.

### Return value

A new `BounceInterpolator`.

### Exceptions

**`TypeError`**

- One argument is passed and it is not an object, `null` or `undefined`: `Failed to construct 'BounceInterpolator': parameter 1 is not of type 'object'.`

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const ball = new TextView();
  ball.text = '●';
  ball.textSize = 40;
  ball.translationY = -300;
  e.activity.contentView = ball;
  ball.animate({ translationY: 0 }, { duration: 800, interpolator: new BounceInterpolator() });
});
```

**Effect**: After the activity appears, `●` drops from 300 dp above, bounces a few times at its position and settles.

## Corresponding Android API

`new BounceInterpolator()`.

## See also

- [`BounceInterpolator`](../bounce-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
