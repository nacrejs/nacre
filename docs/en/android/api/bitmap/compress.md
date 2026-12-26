---
type: reference
native: "android.graphics.Bitmap#compress"
---

# `Bitmap`: `compress()` method

The **`compress()`** method encodes the image into a JPEG, PNG or WebP image file and gives the file's content as a [`Blob`](../blob.md).

## Syntax

```
compress({ format })
compress({ format, quality })
```

### Parameters

**`options.format`**

The file format, required:

| Value | Format | The `Blob`'s `type` |
| --- | --- | --- |
| `'jpeg'` | JPEG: lossy, stores no alpha | `'image/jpeg'` |
| `'png'` | PNG: lossless | `'image/png'` |
| `'webpLossy'` | WebP with lossy compression | `'image/webp'` |
| `'webpLossless'` | WebP with lossless compression | `'image/webp'` |

**`options.quality`** <small>optional</small>

An integer from 0 to 100 (decimal values are truncated toward zero): how much detail a lossy format keeps. The larger it is, the closer to the original and the larger the file. Defaults to `92`.

It only affects `'jpeg'` and `'webpLossy'`. `'png'` and `'webpLossless'` ignore it: `'png'` gives the same file whatever is written, and `'webpLossless'` always encodes at the setting that gives the smallest file. When written, it must still be between 0 and 100, or the call is rejected just the same.

### Return value

A `Promise` that fulfills with a [`Blob`](../blob.md): the whole content of the image file, with the `type` shown in the table above.

The pixels encoded are those at the moment of the call: changing the image after the call doesn't change the file you get.

### Exceptions

Nothing is thrown on the spot. In the cases below the `Promise` is rejected, and each error message starts with `Failed to execute 'compress' on 'Bitmap': `; only the second half is written below.

**`TypeError`**

- No argument passed: `1 argument required, but only 0 present.`
- The argument is not an object, for example passing by position like Java, `compress('jpeg', 90)`: `expected an object, got "jpeg"`.
- `format` isn't written: `required member format is undefined.`
- `format` is a name that isn't recognized: `format has no value "gif"; expected one of: jpeg / png / webpLossy / webpLossless`.
- `quality` is not a finite number: `quality: expected a finite number, got "abc"`.

**`RangeError`**

- `quality` is not between 0 and 100: `quality: expected an integer between 0 and 100, got 101`.
- There isn't enough memory: `message` starts with `out of memory`, without the first half above.

**`DOMException` (`InvalidStateError`)**

The image has already been [`recycle()`](recycle.md)d: `the bitmap has been recycled`.

**`DOMException` (`EncodingError`)**

Android fails to encode it: `compress: the bitmap could not be encoded`, without the first half above.

## Description

- Encoding happens in the background, and the UI keeps responding while you wait. A large image takes a while: on a Pixel 6 (Android 17), encoding a 4000 × 3000 photo takes 260–290 milliseconds as JPEG and about 2.4 seconds as PNG. For saving photos, `'jpeg'` is recommended.
- To keep the alpha of an image that has it, use `'png'`, `'webpLossy'` or `'webpLossless'`.
- An image in graphics memory ([`config`](config.md) is `'hardware'`) can be encoded too.
- Until the returned `Promise` settles, this image's [`recycle()`](recycle.md) throws `InvalidStateError`.
- The `Blob` you get can be handed straight to [`application.fileSystem.writeBytes()`](../file-system/writebytes.md) to save it as a file, used as the `body` of [`fetch()`](../fetch.md) to upload it, or handed to [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) to decode it back.

## Examples

```js
const photo = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const png = await photo.compress({ format: 'png' });
console.log(png.type);
const back = await AImageDecoder.decodeBitmap(png, { allocator: 'software' });
console.log(back.width, back.height, back.getPixel(0, 0), back.getPixel(39, 0));
```

**Result**: When `assets/images/halves.png` is a 40 × 30 image, red on the left half and blue on the right half, the console first prints `image/png`, then `40 30 #ff0000 #0000ff`: PNG is lossless, so the pixels decoded back are the same.

```js
const canvas = Bitmap.createBitmap({ width: 64, height: 64 });
canvas.eraseColor('#3366cc');
const jpeg = await canvas.compress({ format: 'jpeg', quality: 80 });
const fs = application.fileSystem;
await fs.writeBytes(fs.files + '/blue.jpg', jpeg);
console.log(jpeg.type);
```

**Result**: The console prints `image/jpeg`. The app's [`files`](../file-system/files.md) directory has a new `blue.jpg`.

## Corresponding Android API

`Bitmap.compress(Bitmap.CompressFormat format, int quality, OutputStream stream)`. The differences:

- Java writes the file into an `OutputStream` the caller provides and returns whether it succeeded; here the `Promise` fulfills with a `Blob`, and is rejected with `EncodingError` on failure.
- Java encodes synchronously on the calling thread; here it encodes in the background and returns a `Promise`.
- `format` and `quality` are written as an options object, and `quality` can be left out.
- Java's `quality` is an integer from 0 to 100; here it is also an integer from 0 to 100 (default `92`; decimal values are truncated toward zero). `'webpLossless'` always hands over 100.
- `Bitmap.CompressFormat.JPEG` is written `'jpeg'`, `PNG` is `'png'`, `WEBP_LOSSY` is `'webpLossy'`, and `WEBP_LOSSLESS` is `'webpLossless'`.

## See also

- [`Blob`](../blob.md): the file content you get
- [`writeBytes()`](../file-system/writebytes.md): saves a `Blob` as a file
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md): decodes an image file into a `Bitmap`
