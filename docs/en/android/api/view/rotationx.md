---
type: reference
native: "android.view.View#setRotationX"
---

# `View`: `rotationX` property

The **`rotationX`** property is the angle the view has turned around the horizontal axis, in degrees. The axis passes through [`pivot`](pivot.md), and the view flips up and down like a calendar page, with perspective.

## Value

A number, in degrees, which can be fractional or negative.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `0`.
- The strength of the perspective is decided by [`cameraDistance`](cameradistance.md): the smaller the distance, the more obvious it is that near things are larger and far things smaller.
- It changes only how the view is drawn, not the layout.
- Animations also change it: [`animate()`](animate.md) and [`ObjectAnimator`](../object-animator.md). While the view is in an activity, what you read is the system's current value, and halfway through an animation you read an in-between value; when the view is taken out, the value at that moment stays in JS.

### Invalid values

Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `rotationX: expected a finite number, got "x"`, and the value doesn't change. A number in a string is converted as usual.

## Examples

```js
const card = new View();
card.rotationX = 30;
console.log(card.rotationX);
```

**Result**: The console prints `30`. After it is put in an activity, `card` is tilted 30° around the horizontal axis through its center, with one of the top and bottom edges near and the other far.

## Corresponding Android API

`View.setRotationX(float)` and `getRotationX()`.

## See also

- [`rotationY`](rotationy.md): rotate around the vertical axis
- [`rotation`](rotation.md): rotate in the plane of the screen
- [`cameraDistance`](cameradistance.md): the strength of the perspective
