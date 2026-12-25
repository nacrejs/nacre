---
type: reference
native: "android.widget.ImageView#setAdjustViewBounds"
---

# `ImageView`: `adjustViewBounds` property

The **`adjustViewBounds`** property is whether the view's size is adjusted to the image's aspect ratio.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- `true`: when laying out, makes the view's aspect ratio the same as the image's. [`maxWidth`](maxwidth.md) and [`maxHeight`](maxheight.md) only take effect then. When one direction is a fixed dp value or `'matchParent'` and the other is `'wrapContent'`, the `'wrapContent'` direction is worked out from the image's ratio.
- `false`: the view's size is decided only by [`layout`](../view/layout.md) and the image's own size, and the image is fitted into the view according to [`scaleType`](scaletype.md).
- Writing it doesn't change [`scaleType`](scaletype.md): what you read back is still the value you wrote.

Measured on a Pixel 6 (Android 17): for an image 400 × 300 pixels with a [`density`](../bitmap/density.md) of 160, with `adjustViewBounds` `true`, `maxWidth` 50, and both width and height `'wrapContent'`, the view is laid out at 49.90 × 37.33 dp: the width is 50 dp rounded to whole pixels, and the height shrinks with the width following the image's 4:3.

### Invalid values

No error. The value is converted to a boolean as truthy or falsy: `1` gives `true`, and `'false'` also gives `true`.

## Examples

```js
const banner = new ImageView();
banner.layout = { width: 'matchParent', height: 'wrapContent' };
banner.adjustViewBounds = true;
console.log(banner.adjustViewBounds);
```

**Result**: The console prints `true`. After being put in an activity and given a `drawable`, `banner` fills the parent's width and its height is worked out from the image's aspect ratio, so the whole image is visible with no empty space.

## Corresponding Android API

`ImageView.setAdjustViewBounds(boolean)` and `getAdjustViewBounds()`. Java's `setAdjustViewBounds(true)` changes `scaleType` to `FIT_CENTER`; JS doesn't.

## See also

- [`maxWidth`](maxwidth.md), [`maxHeight`](maxheight.md): limit the size produced by the ratio adjustment
- [`scaleType`](scaletype.md): how the image is fitted into the view
- [Showing images](../../guides/images.md)
