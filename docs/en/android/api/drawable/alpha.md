---
type: reference
native: "android.graphics.drawable.Drawable#setAlpha"
---

# `Drawable`: `alpha` property

The **`alpha`** property is the opacity of the whole [`Drawable`](../drawable.md): 0 is fully transparent, 1 is unchanged. It is multiplied onto the `Drawable`'s own color; for example, a semi-transparent color multiplied by 0.5 becomes more transparent.

## Value

A number, 0 to 1, which can be fractional.

- Readable: yes.
- Writable: yes. It can be written at any time, whether or not the `Drawable` is used on a view.
- Default: `1`.
- It changes only this `Drawable`. To make the view's content and child views transparent along with it, use the view's [`alpha`](../view/alpha.md).
- The [`color`](../color-drawable/color.md) of a [`ColorDrawable`](../color-drawable.md) still reads back the color you wrote; it isn't multiplied by this opacity.

### Invalid values

- Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `alpha: expected a finite number, got "x"`.
- Not between 0 and 1: throws `RangeError`, for example `alpha: expected a number between 0 and 1, got 2`. Java's 0–255 style (`255`) is also this case.
- After a throw the value doesn't change. A number in a string is converted as usual: `'0.25'` gives 0.25.

## Examples

```js
const overlay = new ColorDrawable('#000000');
overlay.alpha = 0.4;
console.log(overlay.alpha, overlay.color);
```

**Result**: The console prints `0.4 #000000`. Used as a foreground, it is a layer of black at 40% opacity.

## Corresponding Android API

`Drawable.setAlpha(int)` and `getAlpha()`. Java's range is 0–255; here it is 0–1.

## See also

- [`View`: `alpha`](../view/alpha.md): the opacity of the whole view
