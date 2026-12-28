---
type: reference
native: "android.animation.ValueAnimator$AnimatorUpdateListener#onAnimationUpdate"
---

# `Animator`: `update` event

The **`update`** event is dispatched each time an animator computes the value for a frame while playing. Read [`animatedValue`](../value-animator/animatedvalue.md) in the listener to get this frame's value.

## Syntax

```
animator.addEventListener('update', (event) => { })
```

## Event object

An [`Event`](../event.md). `target` is this animator. It cannot be canceled and carries no other data.

## When it is dispatched

- Once per frame while playing.
- The last `update` reads the end value.
- With a linear interpolator ([`LinearInterpolator`](../linear-interpolator.md)), the values read during one play change monotonically.
- It is dispatched a little later.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const label = new TextView(e.activity);
  label.setTextSize(0, 64);
  e.activity.setContentView(label);

  const count = new ValueAnimator({ values: [0, 500], duration: 1500, interpolator: new LinearInterpolator() });
  count.addEventListener('update', () => {
    const value = count.animatedValue;
    if (typeof value === 'number') label.text = String(Math.round(value));
  });
  count.start();
});
```

**Effect**: After the activity appears, the number rises from 0 to 500 at a constant speed over 1.5 seconds.

## Corresponding Android API

`ValueAnimator.addUpdateListener()` and `AnimatorUpdateListener.onAnimationUpdate()`. The Java callback receives the animator as a parameter; in JS, read it from `event.target` or from the original variable.

## See also

- [`animatedValue`](../value-animator/animatedvalue.md), [`animatedFraction`](../value-animator/animatedfraction.md)
- [`requestAnimationFrame()`](../request-animation-frame.md): use it when you don't need a series of values and only want to run code on every frame
