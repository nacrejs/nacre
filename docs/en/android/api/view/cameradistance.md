---
type: reference
native: "android.view.View#setCameraDistance"
---

# `View`: `cameraDistance` property

The **`cameraDistance`** property is the distance from the viewpoint to the view when rotating around the horizontal or vertical axis ([`rotationX`](rotationx.md), [`rotationY`](rotationy.md)), in [dp](../units.md). The smaller the distance, the stronger the perspective: near parts get larger and far parts get smaller.

## Value

A number, in dp, 0 or greater, which can be fractional.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `1280`, the distance a newly created view has in the system.
- It only affects `rotationX` and `rotationY`; it has no effect on [`rotation`](rotation.md), scaling or translation.
- When the view is rotated close to 90°, a distance that is too small makes the near end of the view blow up. In flip animations it is often raised, for example to `4000`.

### Invalid values

- Not a finite number: throws `TypeError`, for example `cameraDistance: expected a finite number, got "x"`.
- A negative number: throws `RangeError`, for example `cameraDistance: expected a number not less than 0, got -1`.
- After a throw the value doesn't change. A number in a string is converted as usual.

## Examples

```js
const card = new View();
card.cameraDistance = 4000;
card.rotationY = 60;
console.log(card.cameraDistance);
```

**Result**: The console prints `4000`. After it is put in an activity, `card` is rotated 60° around the vertical axis, with weaker perspective than the default.

## Corresponding Android API

`View.setCameraDistance(float)` and `getCameraDistance()`. Java takes pixels; here it is dp.

## See also

- [`rotationX`](rotationx.md), [`rotationY`](rotationy.md): the two rotations it affects
