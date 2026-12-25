---
type: reference
native: "android.graphics.Bitmap#createScaledBitmap"
---

# `Bitmap.createScaledBitmap()` static method

The **`Bitmap.createScaledBitmap()`** static method scales an image to the given width and height and gives a new [`Bitmap`](../bitmap.md). The original image doesn't change.

## Syntax

```
Bitmap.createScaledBitmap(src, { width, height })
Bitmap.createScaledBitmap(src, { width, height, filter })
```

### Parameters

**`src`**

The `Bitmap` to scale.

**`options.width`**

The new image's width, an integer greater than 0, in pixels. A fraction has its fractional part dropped. Required.

**`options.height`**

The new image's height, an integer greater than 0, in pixels. Required.

**`options.filter`** <small>Optional</small>

A boolean, whether to interpolate between adjacent pixels when scaling. If omitted it is `true`: the enlarged or shrunk image is smoother. When `false`, each new pixel takes the nearest original pixel, and enlarged you can see individual blocks.

### Return value

A new `Bitmap` whose width and height are `width` × `height`. When the aspect ratio differs from the original, the image is distorted.

One exception: when `src` can't be changed ([`isMutable`](ismutable.md) is `false`) and the width and height are the same as the original, what is returned is `src` itself.

The method is synchronous: it returns the new image directly, not a `Promise`.

### Exceptions

Every error message starts with `Failed to execute 'createScaledBitmap' on 'Bitmap': `; only the second half is written below.

**`TypeError`**

- Too few arguments: `2 arguments required, but only 1 present.`
- `src` is not a `Bitmap`: `expected a Bitmap, got Object`.
- The second argument is not an object, for example passing by position like Java, `createScaledBitmap(src, 80, 60, true)`: `parameter 2 is not of type 'object'.`
- `width` or `height` is missing: `required member height is undefined.`
- The width or height is not a finite number: `width: expected a finite number, got "a"`.

**`RangeError`**

The width or height is not greater than 0: `width: expected an integer greater than 0, got 0`.

**`DOMException` (`InvalidStateError`)**

`src` has already been [`recycle()`](recycle.md)d: `the bitmap has been recycled`.

## Description

To get a smaller image to show, it is recommended to use the `targetSize` or `targetSampleSize` of [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) at decoding time: you don't have to decode the original first, and there are never two images in memory at once.

## Examples

```js
const photo = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const big = Bitmap.createScaledBitmap(photo, { width: 80, height: 60 });
console.log(big.width, big.height, big === photo);
console.log(big.getPixel(10, 10), big.getPixel(70, 50));
```

**Result**: When `assets/images/halves.png` is a 40 × 30 image, red on the left and blue on the right, the console first prints `80 60 false`, then `#ff0000 #0000ff`.

```js
const gpu = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'hardware' });
const same = Bitmap.createScaledBitmap(gpu, { width: gpu.width, height: gpu.height });
console.log(same === gpu);
```

**Result**: The console prints `true`. An image in graphics memory can't be changed, so scaling it to its original size gives itself.

## Corresponding Android API

`Bitmap.createScaledBitmap(Bitmap src, int dstWidth, int dstHeight, boolean filter)`. The width, height and `filter` are written as an options object; Java requires `filter`, and here omitting it is `true`.

## See also

- [`Bitmap.createBitmap()`](createbitmap.md): cuts out a block
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md): shrink at decoding time
