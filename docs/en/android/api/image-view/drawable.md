---
type: reference
native: "android.widget.ImageView#setImageDrawable"
---

# `ImageView`: `drawable` property

The **`drawable`** property is the content an `ImageView` shows.

## Value

A [`Drawable`](../drawable.md), or `null`.

- Readable: yes. What you read back is the object you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `null`, which shows nothing.
- Any `Drawable` can be written: a decoded image ([`BitmapDrawable`](../bitmap-drawable.md)), an animated image ([`AnimatedImageDrawable`](../animated-image-drawable.md)), and appearances such as [`ColorDrawable`](../color-drawable.md) and [`GradientDrawable`](../gradient-drawable.md).
- A [`Bitmap`](../bitmap.md) can't be written directly; wrap it in `new BitmapDrawable(bitmap)` first.
- The same `Drawable` can be written to several views at once, and can also serve as another view's [`background`](../view/background.md) at the same time.
- When the view's width and height are `'wrapContent'`, the view's size follows the content. When the size changes the view dispatches [`layoutchange`](../view/layoutchange-event.md). How large one pixel of the image is, see [`density`](../bitmap/density.md) of [`Bitmap`](../bitmap.md).
- How the content is fitted into the view when their ratios differ is decided by [`scaleType`](scaletype.md).
- If you later change a property of the `Drawable` itself (for example [`bitmap`](../bitmap-drawable/bitmap.md) of `BitmapDrawable`), what the view shows follows, and you don't need to write `drawable` again.

### Invalid values

Neither a `Drawable` nor `null`: throws `TypeError`, and the value doesn't change. For example, writing a `Bitmap` gives the error `drawable: expected a Drawable, got Bitmap`. `undefined` is the same as `null`.

## Examples

```js
const bitmap = await AImageDecoder.decodeBitmap('images/logo.png');
const logo = new ImageView();
logo.drawable = new BitmapDrawable(bitmap);
console.log(logo.drawable instanceof BitmapDrawable);
```

**Result**: The console prints `true`. After being put in an activity, `logo` shows `assets/images/logo.png`.

```js
const placeholder = new ImageView();
placeholder.layout = { width: 80, height: 80 };
placeholder.drawable = new ColorDrawable('#eeeeee');
```

**Effect**: After being put in an activity it is a light gray block 80 × 80 dp; you can use this as a placeholder until an image has downloaded.

## Corresponding Android API

`ImageView.setImageDrawable(Drawable)` and `getDrawable()`. Java's `setImageBitmap(bitmap)` is written `iv.drawable = new BitmapDrawable(bitmap)`.

## See also

- [`BitmapDrawable`](../bitmap-drawable.md): shows one decoded image
- [`AImageDecoder.decodeDrawable()`](../a-image-decoder/decodedrawable.md): decodes straight to a `Drawable` that can be written here
- [`scaleType`](scaletype.md): how the content is fitted into the view
- [Showing images](../../guides/images.md)
