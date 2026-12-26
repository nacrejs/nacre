---
type: reference
native: "android.graphics.drawable.Drawable#setLevel"
---

# `Drawable`: `level` property

The **`level`** property is the [`Drawable`](../drawable.md)'s level (an integer from 0 to 10000), used for proportional drawing when [`useLevel`](../gradient-drawable/uselevel.md) is enabled, such as a ring-shaped [`GradientDrawable`](../gradient-drawable.md) progress indicator.

## Value

An integer from 0 to 10000. Decimal numbers are truncated toward zero.

- Readable: yes.
- Writable: yes. Can be written at any time, whether or not the `Drawable` is used on a view.
- Default: `0`.

### Invalid values

- Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`.
- Outside 0 to 10000: throws `RangeError`.
- Leaves the previous value unchanged on error.

## Example

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.useLevel = true;
ring.level = 5000;
ring.color = '#1e88e5';
```

**Effect**: Draws a half-circle (50%) progress ring.

## Corresponding Android API

`Drawable.setLevel(int)` and `getLevel()`.

## See also

- [`GradientDrawable`: `useLevel`](../gradient-drawable/uselevel.md): enables drawing proportional to `level`
