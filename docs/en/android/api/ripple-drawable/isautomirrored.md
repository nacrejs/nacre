---
type: reference
native: "android.graphics.drawable.LayerDrawable#setAutoMirrored"
---

# `RippleDrawable`: `isAutoMirrored` property

The **`isAutoMirrored`** property says whether this [`RippleDrawable`](../ripple-drawable.md) is drawn flipped left to right when the view using it lays out right to left.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written at any time, whether or not the `RippleDrawable` is used on a view.
- Default: `false`.
- `true`: when the view's [`layoutDirection`](../view/layoutdirection.md) works out to right to left (it says `'rtl'`, or it follows a system language written right to left), it is drawn flipped left to right; left to right, it is drawn as is.
- `false`: drawn as is, whatever the direction.
- Only JS changes it, so there is no change event.

### Invalid values

No error. The value is converted to a boolean as truthy or falsy: `0` gives `false`, and `'false'` gives `true`.

## Examples

```js
const ripple = new RippleDrawable('#00000020');
ripple.isAutoMirrored = true;
console.log(ripple.isAutoMirrored);
```

**Result**: The console prints `true`.

## Corresponding Android API

`setAutoMirrored(boolean)` and `isAutoMirrored()`, which `RippleDrawable` inherits from `LayerDrawable`.

## See also

- [`View`: `layoutDirection`](../view/layoutdirection.md): which direction a view lays out in
- [`BitmapDrawable`: `isAutoMirrored`](../bitmap-drawable/isautomirrored.md)
