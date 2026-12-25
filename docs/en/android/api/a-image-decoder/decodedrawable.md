---
type: reference
native: "android.graphics.ImageDecoder#decodeDrawable"
---

# `AImageDecoder.decodeDrawable()` static method

The **`AImageDecoder.decodeDrawable()`** static method decodes an image into a [`Drawable`](../drawable.md) that can be written straight to an [`ImageView`](../image-view.md): an animated image gives an [`AnimatedImageDrawable`](../animated-image-drawable.md) that can play, and any other image gives a [`BitmapDrawable`](../bitmap-drawable.md) holding the decoded [`Bitmap`](../bitmap.md).

## Syntax

```
AImageDecoder.decodeDrawable(input)
AImageDecoder.decodeDrawable(input, options)
```

### Parameters

**`input`**

Where the image comes from, the same as for [`decodeBitmap()`](decodebitmap.md): a path in the project's `assets/` directory, a [`Blob`](../blob.md), an `ArrayBuffer`, a typed array or a `DataView`.

**`options`** <small>Optional</small>

Decoding settings, with the same members as [`decodeBitmap()`](decodebitmap.md#parameters), with one difference: `mutableRequired: true` can't be written.

### Return value

A `Promise` that fulfills with:

- An animated image (for example a multi-frame GIF): an [`AnimatedImageDrawable`](../animated-image-drawable.md). It isn't playing when it comes out; call [`start()`](../animated-image-drawable/start.md) to start playing.
- Any other image: a new [`BitmapDrawable`](../bitmap-drawable.md) whose [`bitmap`](../bitmap-drawable/bitmap.md) is the decoded image, scaled and cropped in width and height according to `options`.

### Exceptions

Nothing is thrown on the spot. The cases in which the `Promise` is rejected are the same as for [`decodeBitmap()`](decodebitmap.md#exceptions), and the error messages start with `Failed to execute 'decodeDrawable' on 'AImageDecoder': `. One more:

**`TypeError`**

- `mutableRequired: true` is written in `options`: `Failed to execute 'decodeDrawable' on 'AImageDecoder': a drawable cannot be decoded as mutable; use decodeBitmap()`.

## Description

Which kind the result is isn't known until decoding finishes. To handle them separately, check with `instanceof`:

```js
const d = await AImageDecoder.decodeDrawable('images/banner.webp');
if (d instanceof AnimatedImageDrawable) {
  d.start();
}
```

When you aren't sure whether an image is animated and you want only a static frame, use [`decodeBitmap()`](decodebitmap.md): for an animated image it decodes only the first frame.

## Examples

```js
application.addEventListener('activitycreate', async (e) => {
  const spinner = new ImageView();
  spinner.layout = { width: 48, height: 48 };
  e.activity.contentView = spinner;

  // The file is the project's assets/images/spin.gif
  const d = await AImageDecoder.decodeDrawable('images/spin.gif');
  spinner.drawable = d;
  if (d instanceof AnimatedImageDrawable) d.start();
});
```

**Effect**: `spin.gif` plays in the 48 × 48 dp view on the activity, looping the number of times written in the file.

```js
const still = await AImageDecoder.decodeDrawable('images/halves.png', { targetSize: { width: 20, height: 15 } });
if (still instanceof BitmapDrawable) {
  console.log(still.bitmap?.width);
}
```

**Result**: When `assets/images/halves.png` is a 40 × 30 PNG, the console prints `20`.

## Corresponding Android API

`ImageDecoder.decodeDrawable(ImageDecoder.Source, ImageDecoder.OnHeaderDecodedListener)`. As with [`decodeBitmap()`](decodebitmap.md#corresponding-android-api), the source is passed directly, a `Promise` is returned, and the settings are written as `options`. Java's `ImageDecoder.decodeDrawable()` returns a `BitmapDrawable` for a static image, and so does this.

## See also

- [`AnimatedImageDrawable`](../animated-image-drawable.md): play and stop an animated image
- [`BitmapDrawable`](../bitmap-drawable.md): the result for a static image
- [`AImageDecoder.decodeBitmap()`](decodebitmap.md): when you only want a `Bitmap`
- [Showing images](../../guides/images.md)
