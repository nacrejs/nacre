---
type: reference
native: "android.widget.ImageView#setImageAlpha"
---

# `ImageView`: `imageAlpha` property

The **`imageAlpha`** property is the opacity of the image in an `ImageView`. It only affects the [`drawable`](drawable.md), not the view's background.

## Value

A number from 0 to 1, which can be fractional. 0 is fully transparent and 1 is fully opaque.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `1`.
- The view's [`alpha`](../view/alpha.md) makes the whole view (background and image) transparent together; `imageAlpha` makes only the image transparent, and the background doesn't change.
- When one animated image is used in several `ImageView`s, each `ImageView`'s `imageAlpha` is independent.

### Invalid values

- Not a finite number (`'x'`, `NaN`): throws `TypeError`, for example `imageAlpha: expected a finite number, got "x"`.
- Not between 0 and 1: throws `RangeError`, for example `imageAlpha: expected a number between 0 and 1, got 128`.
- After a throw the value doesn't change.

## Examples

```js
const watermark = new ImageView();
watermark.imageAlpha = 0.3;
console.log(watermark.imageAlpha);
```

**Result**: The console prints `0.3`. After being put in an activity and given a `drawable`, the image is only 30% opaque, and the content behind it shows through.

## Corresponding Android API

`ImageView.setImageAlpha(int)` and `getImageAlpha()`. Java's range is 0 to 255; here it is 0 to 1: Java's `setImageAlpha(128)` is written `imageAlpha = 0.5`.

## See also

- [`colorFilter`](colorfilter.md): tints the image
- [`View`: `alpha`](../view/alpha.md): the opacity of the whole view
- [`Drawable`: `alpha`](../drawable/alpha.md): the opacity of the `Drawable` itself
