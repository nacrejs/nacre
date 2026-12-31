---
type: reference
native: android.graphics.ImageDecoder
---

# `AImageDecoder`

**`AImageDecoder`** asynchronously decodes image files or in-memory bytes on a background worker thread into a [`Bitmap`](bitmap.md), a [`Drawable`](drawable.md) ([`BitmapDrawable`](bitmap-drawable.md) for still images, [`AnimatedImageDrawable`](animated-image-drawable.md) for animations), or [`AImageDecoder.ImageInfo`](#static-properties).

Because Web defines `ImageDecoder`, Android's `android.graphics.ImageDecoder` is exposed as `AImageDecoder`. Dimensions and crop bounds are in pixels (px).

**Inheritance**: none.

See [Displaying images](../guides/images.md) for downsampling, network images, and local file decoding.

## Constructor

Cannot be constructed with `new`. Both `new AImageDecoder()` and `new AImageDecoder.ImageInfo()` throw `TypeError`.

## Static properties

| Property | Description |
| --- | --- |
| `AImageDecoder.ImageInfo` | Header metadata class returned by `decodeHeader()`, with read-only `width` (px), `height` (px), `mimeType` (string), `isAnimated` (boolean), and `colorSpace` (`string \| null`) |

## Static methods

| Method | Description |
| --- | --- |
| `AImageDecoder.isMimeTypeSupported(mimeType)` | Synchronously checks whether the MIME type is supported (non-string throws `TypeError`) |
| `AImageDecoder.decodeHeader(source)` | Asynchronously reads image header metadata (`Promise<AImageDecoder.ImageInfo>`) |
| `AImageDecoder.decodeBitmap(source, options?)` | Asynchronously decodes a [`Bitmap`](bitmap.md) (first frame for animations; `Promise<Bitmap>`) |
| `AImageDecoder.decodeDrawable(source, options?)` | Asynchronously decodes a [`Drawable`](drawable.md) ([`AnimatedImageDrawable`](animated-image-drawable.md) for animations; `Promise<Drawable>`) |

## Sources and decode options

`source` (`ImageDecoderSource`) accepts:

- A non-empty string: asset-relative path (such as `'images/halves.png'`), `application.fileSystem.assets + '/...'`, or an absolute file path starting with `'/'`.
- A [`Blob`](blob.md).
- An `ArrayBuffer` or `ArrayBufferView` (such as `Uint8Array`).

All fields on `options` (`ImageDecoderOptions`) are optional:

| Option | Description |
| --- | --- |
| `targetSize` | Target pixel dimensions `{ width, height }` (positive integers); mutually exclusive with `targetSampleSize` (rejects with `TypeError`) |
| `targetSampleSize` | Integer subsampling factor (`> 0`, e.g. `2` for half width/height); `<= 0` rejects with `RangeError` |
| `crop` | Crop [`Rect`](rect.md) or `{ left, top, right, bottom }` in px (`right > left`, `bottom > top`) |
| `allocator` | Pixel memory allocator: `'default'`, `'software'`, `'sharedMemory'`, or `'hardware'`; defaults to hardware-backed bitmaps (not directly readable on CPU or usable in software `Canvas.drawBitmap()`, pass `'software'` when needed) |
| `memorySizePolicy` | Memory policy: `'default'` or `'lowRam'` |
| `mutable` | Whether to decode a mutable [`Bitmap`](bitmap.md) |
| `unpremultiplied` | Whether to leave RGB channels unpremultiplied by alpha |
| `decodeAsAlphaMask` | Whether to decode grayscale input as an alpha mask |

Common rejections:

- Missing file or read error: `DOMException` (`NotFoundError`).
- Corrupt or unsupported data: `DOMException` (`EncodingError`).
- Invalid `source` type or conflicting `targetSize`/`targetSampleSize`: `TypeError`.
- Invalid `targetSampleSize` or `crop` bounds: `RangeError`.

## Examples

```js
const info = await AImageDecoder.decodeHeader('images/halves.png');
console.log(info.width, info.height, info.mimeType, info.isAnimated);

const bmp = await AImageDecoder.decodeBitmap('images/halves.png', {
  crop: new Rect(20, 0, 40, 30),
  allocator: 'software',
});
```

## Corresponding Android API

`android.graphics.ImageDecoder`.

## See also

- [`Bitmap`](bitmap.md)
- [`AnimatedImageDrawable`](animated-image-drawable.md)
- [`BitmapDrawable`](bitmap-drawable.md)
- [`Rect`](rect.md)
- [Displaying images](../guides/images.md)
