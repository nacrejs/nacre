---
type: reference
native: "android.view.View#setRotation"
---

# `View`: `rotation` property

The **`rotation`** property is the angle the view has turned in the plane of the screen, in degrees, with positive being clockwise, rotating around [`pivot`](pivot.md).

## Value

A number, in degrees, which can be fractional or negative.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `0`.
- It changes only how the view is drawn, not the layout: the positions of the parent and other child views are not affected.
- Animations also change it: [`animate()`](animate.md) and [`ObjectAnimator`](../object-animator.md). While the view is in an activity, what you read is the system's current value, and halfway through an animation you read an in-between value; when the view is taken out, the value at that moment stays in JS.

### Invalid values

Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `rotation: expected a finite number, got "x"`, and the value doesn't change. A number in a string is converted as usual.

## Examples

```js
const arrow = new TextView();
arrow.text = '→';
arrow.rotation = 45;
console.log(arrow.rotation);
```

**Result**: The console prints `45`. After it is put in an activity, the arrow is rotated 45° clockwise around its own center and points to the lower right.

```js
const chevron = new TextView();
chevron.text = '›';
let open = false;
chevron.addEventListener('click', () => {
  open = !open;
  chevron.animate({ rotation: open ? 90 : 0 }, { duration: 200 });
});
```

**Effect**: On each tap, `chevron` turns over 200 ms to point down or back to point right.

## Corresponding Android API

`View.setRotation(float)` and `getRotation()`.

## See also

- [`rotationX`](rotationx.md), [`rotationY`](rotationy.md): flip around the horizontal and vertical axes
- [`pivot`](pivot.md): the center of rotation
- [Units](../units.md#angles-degrees)
