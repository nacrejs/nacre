---
type: reference
native: "android.graphics.drawable.BitmapDrawable#setFilterBitmap"
---

# `BitmapDrawable`: `isFilterBitmap` property

The **`isFilterBitmap`** property is whether the image is interpolated between adjacent pixels when it is drawn enlarged or shrunk.

## Value

A boolean.

- Readable: yes.
- Writable: yes.
- Default: `true`.
- `true`: interpolates, and the scaled image is smoother. Use it for images such as photos.
- `false`: no interpolation, and each screen pixel takes the nearest pixel of the image. Pixel art keeps clear edges when enlarged, and you can see individual blocks.
- It only makes a difference when the size the image is drawn at differs from its own size.

### Invalid values

No error. The value is converted to a boolean as truthy or falsy: `0` gives `false`, and `'false'` gives `true`.

## Examples

```js
const sprite = await AImageDecoder.decodeBitmap('images/sprite.png');
const d = new BitmapDrawable(sprite);
d.isFilterBitmap = false;

const view = new ImageView();
view.layout = { width: 128, height: 128 };
view.drawable = d;
```

**Effect**: After `view` is put in an activity, the pixel art is enlarged to 128 × 128 dp, and each pixel is a block with clear edges.

## Corresponding Android API

`BitmapDrawable.setFilterBitmap(boolean)` and `isFilterBitmap()`.

## See also

- [`Bitmap.createScaledBitmap()`](../bitmap/createscaledbitmap.md): the `filter` when scaling into a new image
- [`BitmapDrawable`](../bitmap-drawable.md)
