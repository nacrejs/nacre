---
type: reference
native: "android.view.View#setScaleX"
---

# `View`: `scaleX` property

The **`scaleX`** property is the view's scale factor in the horizontal direction, scaling around [`pivot`](pivot.md).

## Value

A number, a factor, which can be fractional or negative.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `1`, original size.
- Greater than 1 enlarges, between 0 and 1 shrinks, 0 shrinks the horizontal direction to nothing, and a negative number flips and then scales: `-1` mirrors the horizontal direction.
- It changes only how the view is drawn, not the layout: the positions of the parent and other child views are not affected.
- Animations also change it: [`animate()`](animate.md) and [`ObjectAnimator`](../object-animator.md). While the view is in an activity, what you read is the system's current value, and halfway through an animation you read an in-between value; when the view is taken out, the value at that moment stays in JS.

### Invalid values

Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `scaleX: expected a finite number, got "x"`, and the value doesn't change. A number in a string is converted as usual.

## Examples

```js
const icon = new View();
icon.scaleX = 1.5;
console.log(icon.scaleX);
```

**Result**: The console prints `1.5`. After it is put in an activity, `icon` is widened horizontally to 1.5 times around its center.

```js
const button = new TextView();
button.text = 'Press me';
button.addEventListener('click', async () => {
  await button.animate({ scaleX: 0.95, scaleY: 0.95 }, { duration: 80 });
  await button.animate({ scaleX: 1, scaleY: 1 }, { duration: 80 });
});
```

**Effect**: Tap `button` and it first shrinks to 95%, then springs back to its original size.

## Corresponding Android API

`View.setScaleX(float)` and `getScaleX()`.

## See also

- [`scaleY`](scaley.md): scaling in the other direction
- [`pivot`](pivot.md): the center of scaling
- [`animate()`](animate.md): change it with an animation
