---
type: reference
native: "android.view.View#setRotationY"
---

# `View`: `rotationY` property

The **`rotationY`** property is the angle the view has turned around the vertical axis, in degrees. The axis passes through [`pivot`](pivot.md), and the view flips left and right like a book page, with perspective.

## Value

A number, in degrees, which can be fractional or negative.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `0`.
- The strength of the perspective is decided by [`cameraDistance`](cameradistance.md): the smaller the distance, the more obvious it is that near things are larger and far things smaller.
- It changes only how the view is drawn, not the layout.
- Animations also change it: [`animate()`](animate.md) and [`ObjectAnimator`](../object-animator.md). While the view is in an activity, what you read is the system's current value, and halfway through an animation you read an in-between value; when the view is taken out, the value at that moment stays in JS.

### Invalid values

Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `rotationY: expected a finite number, got "x"`, and the value doesn't change. A number in a string is converted as usual.

## Examples

```js
const card = new TextView();
card.text = 'Front';
card.cameraDistance = 4000;
card.addEventListener('click', async () => {
  await card.animate({ rotationY: 90 }, { duration: 150 });
  card.text = card.text === 'Front' ? 'Back' : 'Front';
  card.rotationY = -90;
  await card.animate({ rotationY: 0 }, { duration: 150 });
});
```

**Effect**: Tap `card` and it flips sideways, switches to the text of the other side when it is edge-on, then flips back to face the screen.

## Corresponding Android API

`View.setRotationY(float)` and `getRotationY()`.

## See also

- [`rotationX`](rotationx.md): rotate around the horizontal axis
- [`cameraDistance`](cameradistance.md): the strength of the perspective
- [`animate()`](animate.md): change it with an animation
