---
type: reference
native: "android.view.View#setPivotX"
---

# `View`: `pivot` property

The **`pivot`** property is the center point of scaling and rotation: [`scaleX`](scalex.md) and [`scaleY`](scaley.md) scale around it, [`rotation`](rotation.md) rotates around it, and the axes of [`rotationX`](rotationx.md) and [`rotationY`](rotationy.md) pass through it.

## Value

`null`, or an object `{ x, y }`:

| Member | Type | Description |
| --- | --- | --- |
| `x` | number | Distance from the left edge of the view, in dp |
| `y` | number | Distance from the top edge of the view, in dp |

- Readable: yes. What you read back is a frozen copy, not the object you wrote; changing the original object after writing it doesn't change the property. If nothing is written in between, every read returns the same object.
- Writable: yes. It can be written while the view is free.
- Default: `null`, the center point is in the middle of the view, and stays in the middle when the view's size changes.
- `x` and `y` can be fractional or negative, and can also be outside the view.

### Invalid values

It throws `TypeError`, and the value doesn't change:

- Neither an object nor `null`: `pivot: expected an object { x, y } or null, got 5`.
- A member is missing: `pivot: required member y is undefined.`.
- A member is not a finite number: `pivot: expected a finite number, got "x"`.

A string in a member is converted to a number as usual: `{ x: '5', y: 6 }` reads back `{ x: 5, y: 6 }`. `undefined` gives `null`.

## Examples

```js
const needle = new View();
needle.pivot = { x: 0, y: 0 };
needle.rotation = 30;
console.log(JSON.stringify(needle.pivot));
```

**Result**: The console prints `{"x":0,"y":0}`. After it is put in an activity, `needle` is rotated 30° clockwise around its own top-left corner.

```js
const needle2 = new View();
needle2.pivot = { x: 10, y: 10 };
needle2.pivot = null;
console.log(needle2.pivot);
```

**Result**: The console prints `null`. The center point goes back to the middle of the view.

## Corresponding Android API

`View.setPivotX(float)`, `setPivotY(float)`, `resetPivot()`, `getPivotX()`, `getPivotY()` and `isPivotSet()` are merged into this one property: the two coordinates are written together; `resetPivot()` is written `null`; `isPivotSet()` is `pivot !== null`. Java takes pixels; here it is dp.

## See also

- [`rotation`](rotation.md), [`scaleX`](scalex.md): transforms around it
