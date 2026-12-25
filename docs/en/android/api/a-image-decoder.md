---
type: reference
native: android.graphics.ImageDecoder
status: partial
---

# `AImageDecoder`

**`AImageDecoder`** decodes an image file into an image that can be shown: a [`Bitmap`](bitmap.md), or a [`BitmapDrawable`](bitmap-drawable.md) or [`AnimatedImageDrawable`](animated-image-drawable.md) that can be written straight to an [`ImageView`](image-view.md). It can read PNG, JPEG, WebP, GIF, HEIF and other formats.

It is Android's `ImageDecoder`. The web already has an interface called `ImageDecoder`, so in JS an `A` is added in front of the name, see [Native classes](native-classes.md#class-and-member-names). There is no global named `ImageDecoder`.

`AImageDecoder` has only static methods. Where the image comes from is passed directly as the first argument:

- A string: a path relative to the project's `assets/` directory. When the file is at `<project>/assets/images/photo.png`, write `'images/photo.png'`.
- A [`Blob`](blob.md): for example an image downloaded with [`fetch()`](fetch.md) and read with `res.blob()`.
- An `ArrayBuffer`, or a typed array such as `Uint8Array`, or a `DataView`. A typed array or `DataView` reads only the range of bytes it can see.

Decoding happens in the background. All three decoding methods return a `Promise`, and the UI keeps responding while you wait. If an argument is wrong, the file doesn't exist, or the content isn't an image, the `Promise` is rejected with an error and nothing is thrown on the spot. An image's width and height, the decoded size and the crop range are all in pixels, see [Units](units.md#pixels-in-images).

**Inheritance**: no parent class.

To read an image in the project, decode to the displayed size, or decode an image downloaded from the network, see the guide [Showing images](../guides/images.md).

## Constructor

It can't be created with `new`. `new AImageDecoder()` throws:

```
TypeError: Illegal constructor: AImageDecoder cannot be constructed; use AImageDecoder.decodeBitmap() or AImageDecoder.decodeDrawable()
```

## Static properties

| Property | Description |
| --- | --- |
| [`AImageDecoder.ImageInfo`](a-image-decoder/imageinfo.md) <small>read-only</small> | The class of the result of `decodeHeader()`: the image's width and height, type, and whether it is animated |

## Static methods

| Method | Description |
| --- | --- |
| [`AImageDecoder.decodeHeader()`](a-image-decoder/decodeheader.md) | Reads only the start of the image to get the width and height, type, and whether it is animated, without decoding pixels |
| [`AImageDecoder.decodeBitmap()`](a-image-decoder/decodebitmap.md) | Decodes into a `Bitmap`. An animated image gives its first frame |
| [`AImageDecoder.decodeDrawable()`](a-image-decoder/decodedrawable.md) | Decodes into a `Drawable` that can be written to an `ImageView`. An animated image gives an `AnimatedImageDrawable` |
| [`AImageDecoder.isMimeTypeSupported()`](a-image-decoder/ismimetypesupported.md) | Whether an image type can be decoded |

## Decoding settings

The second argument of `decodeBitmap()` and `decodeDrawable()` is an optional options object, with all sizes in pixels:

| Member | What it does |
| --- | --- |
| `targetSize` | Decodes to this width and height |
| `targetSampleSize` | Decodes to 1/n of the original |
| `crop` | Decodes only part of the image |
| `allocator` | Which kind of memory the pixels go in |
| `memorySizePolicy` | Whether the system may use a more memory-saving format |
| `mutableRequired` | Decodes to a `Bitmap` that can be changed (`decodeBitmap()` only) |
| `unpremultipliedRequired` | Color components aren't premultiplied by the alpha |
| `decodeAsAlphaMaskEnabled` | Treats a single-channel grayscale image as an alpha mask |

For the values of each and the errors when they are written wrong, see [`decodeBitmap()`](a-image-decoder/decodebitmap.md).

## Examples

### Read the image's size, then decode as needed

```js
const info = await AImageDecoder.decodeHeader('images/photo.jpg');
console.log(info.size.width, info.size.height, info.mimeType);

// An image wider than 1000 pixels is decoded to 1/4 of the original
const options = info.size.width > 1000 ? { targetSampleSize: 4 } : {};
const bitmap = await AImageDecoder.decodeBitmap('images/photo.jpg', options);
console.log(bitmap.width, bitmap.height);
```

**Result**: When `assets/images/photo.jpg` is a 4000 × 3000 JPEG, the console first prints `4000 3000 image/jpeg`, then `1000 750`.

### The file doesn't exist

```js
try {
  await AImageDecoder.decodeBitmap('images/missing.png');
} catch (err) {
  console.log(err instanceof Error, err.name);
}
```

**Result**: When `assets/images/missing.png` doesn't exist, the console prints `true FileNotFoundException`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `ImageDecoder.createSource(assets, "images/photo.png")` then `decodeBitmap(source)` | `await AImageDecoder.decodeBitmap('images/photo.png')` |
| `ImageDecoder.createSource(byteBuffer)` | Pass a `Blob`, `ArrayBuffer` or typed array directly |
| `decodeBitmap(source, (decoder, info, src) -> decoder.setTargetSize(w, h))` | `decodeBitmap(input, { targetSize: { width: w, height: h } })` |
| `decoder.setCrop(new Rect(l, t, r, b))` | `{ crop: { x: l, y: t, width: r - l, height: b - t } }` |
| `decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE)` | `{ allocator: 'software' }` |
| `ImageDecoder.isMimeTypeSupported("image/webp")` | `AImageDecoder.isMimeTypeSupported('image/webp')` |

Java's decoding is synchronous; in JS all of it returns a `Promise` and decodes in the background. The setting methods Java calls inside `OnHeaderDecodedListener` are written in JS as members of the second argument.

## See also

- [Showing images](../guides/images.md): reading an image in the project, decoding to the displayed size, images downloaded from the network
- [`Bitmap`](bitmap.md): the result of `decodeBitmap()`
- [`BitmapDrawable`](bitmap-drawable.md), [`AnimatedImageDrawable`](animated-image-drawable.md): the results of `decodeDrawable()`
- [`ImageView`](image-view.md): shows the decoded image
