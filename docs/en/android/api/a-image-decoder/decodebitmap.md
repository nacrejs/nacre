---
type: reference
native: "android.graphics.ImageDecoder#decodeBitmap"
---

# `AImageDecoder.decodeBitmap()` static method

The **`AImageDecoder.decodeBitmap()`** static method decodes an image into a [`Bitmap`](../bitmap.md). An animated image gives its first frame.

## Syntax

```
AImageDecoder.decodeBitmap(input)
AImageDecoder.decodeBitmap(input, options)
```

### Parameters

**`input`**

Where the image comes from, one of these:

- A string: a path relative to the project's `assets/` directory. When the file is at `<project>/assets/images/photo.png`, write `'images/photo.png'`.
- A [`Blob`](../blob.md): for example an image read from a `fetch()` response with `res.blob()`.
- An `ArrayBuffer`, a typed array (such as `Uint8Array`) or a `DataView`. A typed array or `DataView` reads only the range of bytes it can see.

**`options`** <small>Optional</small>

Decoding settings. Omitting it, passing `null`, or a member being `undefined` is the same as not writing that item. All sizes are in pixels, see [Units](../units.md#pixels-in-images).

**`options.targetSize`**

`{ width, height }`, decodes to this width and height. Both must be written, both integers greater than 0, and a fraction has its fractional part dropped. The image is scaled to this width and height, and it is distorted when the aspect ratio differs from the original. It can't be written together with `targetSampleSize`.

**`options.targetSampleSize`**

An integer n greater than 0: decodes to 1/n of the original width and height. For example, writing 2 for a 40 × 30 image gives 20 × 15. It can't be written together with `targetSize`.

**`options.crop`**

`{ x, y, width, height }`, decodes only this block of the image: `x` and `y` are the position of the block's top-left corner, 0 or greater; `width` and `height` are greater than 0. All four must be written. When `targetSize` or `targetSampleSize` is written, the block's position and size are counted on the scaled image.

**`options.allocator`**

Which kind of memory the pixels go in:

| Value | Effect |
| --- | --- |
| `'default'` | The system decides (the default) |
| `'software'` | In ordinary memory. The decoded `Bitmap`'s [`config`](../bitmap/config.md) is `'argb8888'` or similar, and you can read pixels with [`getPixel()`](../bitmap/getpixel.md) |
| `'sharedMemory'` | In memory that can be shared with other processes |
| `'hardware'` | In graphics memory. The decoded `Bitmap`'s `config` is `'hardware'`, it can't be changed, and `getPixel()` can't read it |

**`options.memorySizePolicy`**

`'default'` (the default) or `'lowRam'`. `'lowRam'` lets the system use a more memory-saving format: on a Pixel 6 (Android 17), an opaque image decodes with a `config` of `'rgb565'`, 2 bytes per pixel.

**`options.mutableRequired`**

A boolean. When `true`, the decoded `Bitmap` can be changed, and [`isMutable`](../bitmap/ismutable.md) is `true`.

**`options.unpremultipliedRequired`**

A boolean. When `true`, the color components aren't premultiplied by the alpha, and the decoded `Bitmap`'s [`isPremultiplied`](../bitmap/ispremultiplied.md) is `false`.

**`options.decodeAsAlphaMaskEnabled`**

A boolean. When `true`, a grayscale image with only one channel is decoded as an alpha mask (`config` is `'alpha8'`). It has no effect on an image with three red, green and blue channels: on a Pixel 6 (Android 17), a three-channel PNG still decodes as `'argb8888'`.

Boolean members are converted as truthy or falsy: `1` gives `true`.

### Return value

A `Promise` that fulfills with a new [`Bitmap`](../bitmap.md). Its [`density`](../bitmap/density.md) is `null`: when it is put in an `ImageView` whose width and height are `'wrapContent'`, one pixel of the image is one pixel on the screen.

### Exceptions

Nothing is thrown on the spot. In the cases below the `Promise` is rejected, and each error message starts with `Failed to execute 'decodeBitmap' on 'AImageDecoder': `; only the second half is written below.

**`TypeError`**

- No argument passed: `1 argument required, but only 0 present.`
- `input` is none of the above: `expected a Blob, an ArrayBuffer, a typed array or a path in assets/, got 42`.
- `options` is not an object (for example `'big'`): `parameter 2 is not of type 'object'.`
- `targetSize` or `crop` is not an object: `targetSize: expected an object, got "big"`.
- `targetSize` or `crop` is missing a member: `targetSize: required member height is undefined.`. A `crop` written Java-style as `{ left, top, right, bottom }` is the same: `crop: required member x is undefined.`.
- A size is not a finite number: `targetSize.width: expected a finite number, got "a"`.
- `targetSize` and `targetSampleSize` written together: `targetSize and targetSampleSize cannot both be given`.
- `allocator: 'hardware'` with `mutableRequired: true`: `a bitmap with allocator 'hardware' cannot be mutable`.
- `allocator: 'hardware'` with `decodeAsAlphaMaskEnabled: true`: `a bitmap with allocator 'hardware' cannot be an alpha mask`.
- `allocator` or `memorySizePolicy` is a name that isn't recognized. These two errors don't have the first half, for example `allocator has no value "gpu"; expected one of: default / software / sharedMemory / hardware`.

**`RangeError`**

- The width or height of `targetSize`, `targetSampleSize`, or the width or height of `crop` is not greater than 0: for example `targetSize.width: expected an integer greater than 0, got 0`.
- `crop`'s `x` or `y` is negative: `crop.x: expected an integer not less than 0, got -1`.

**`Error`**

When the system fails to decode, the `Promise` is rejected with an `Error` whose `name` is the exception name the system gave:

- `'FileNotFoundException'`: there is no such file in `assets/`.
- `'DecodeException'`: the content isn't a recognizable image.
- `'IllegalStateException'`: `crop` goes beyond the image (counted at the scaled size).

## Description

Decoding happens in the background, and the UI keeps responding while you wait. The same path can be decoded any number of times, and each time gives a new `Bitmap`.

When an image is to be shown in a view of fixed size, it is recommended to decode with `targetSize` or `targetSampleSize` to a pixel count close to what the view takes on the screen, rather than decoding the original and then shrinking it: the smaller the decoded image, the less memory it takes. A view's pixel count is its number of dp times the activity's configured [`density`](../configuration/density.md).

## Examples

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', {
  allocator: 'software',
  targetSize: { width: 20, height: 15 },
});
console.log(bitmap.width, bitmap.height, bitmap.config);
```

**Result**: When `assets/images/halves.png` is a 40 × 30 PNG, the console prints `20 15 argb8888`.

```js
// Only the right half
const right = await AImageDecoder.decodeBitmap('images/halves.png', {
  crop: { x: 20, y: 0, width: 20, height: 30 },
});
console.log(right.width + '×' + right.height);
```

**Result**: The console prints `20×30`.

```js
try {
  // Only one of the two ways of shrinking can be written
  await AImageDecoder.decodeBitmap('images/halves.png', { targetSize: { width: 20, height: 15 }, targetSampleSize: 2 });
} catch (err) {
  console.log(String(err));
}
```

**Result**: The console prints `TypeError: Failed to execute 'decodeBitmap' on 'AImageDecoder': targetSize and targetSampleSize cannot both be given`.

## Corresponding Android API

`ImageDecoder.decodeBitmap(ImageDecoder.Source, ImageDecoder.OnHeaderDecodedListener)`. The differences:

- The source is passed directly, with no need to call `ImageDecoder.createSource()` first; the path is relative to the project's `assets/` directory, and no `AssetManager` is passed.
- Java is synchronous; here it returns a `Promise` and decodes in the background.
- `setTargetSize()`, `setTargetSampleSize()`, `setCrop()`, `setAllocator()`, `setMemorySizePolicy()`, `setMutableRequired()`, `setUnpremultipliedRequired()` and `setDecodeAsAlphaMaskEnabled()`, which Java calls inside `OnHeaderDecodedListener`, are written as members of `options`.
- `crop` is `{ x, y, width, height }`, not `Rect`'s left, top, right, bottom.
- `ImageDecoder.ALLOCATOR_SOFTWARE` is written `'software'`, and `ImageDecoder.MEMORY_POLICY_LOW_RAM` is written `'lowRam'`.
- Conflicting combinations are caught on the spot in JS, and the `Promise` is rejected with a `TypeError`; Java throws `IllegalStateException` only at decoding time.

## See also

- [`Bitmap`](../bitmap.md): the decoded image
- [`AImageDecoder.decodeHeader()`](decodeheader.md): read the width and height first, then decide how large to decode
- [`AImageDecoder.decodeDrawable()`](decodedrawable.md): decodes into a `Drawable` that can be shown directly, and animated images can play
- [Showing images](../../guides/images.md)
