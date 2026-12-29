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

None.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const ball = new TextView(e.activity);
  ball.text = '●';
  ball.setTextSize(0, 80);
  ball.translationY = -300;
  e.activity.setContentView(ball);
  ball.animate({ translationY: 0 }, { duration: 800, interpolator: new BounceInterpolator() });
});
```

**Effect**: After the activity appears, `●` drops from 300 px above, bounces a few times at its position and settles.

## Corresponding Android API

`new BounceInterpolator()`.

## See also

- [`BounceInterpolator`](../bounce-interpolator.md)
- [`getInterpolation()`](../base-interpolator/getinterpolation.md)
