---
type: reference
native: android.graphics.BitmapFactory
---

# `BitmapFactory`

**`BitmapFactory`** provides synchronous static methods for decoding [`Bitmap`](bitmap.md) instances from file paths or in-memory binary data. For asynchronous decoding, downsampling, cropping, or animated drawables, use [`AImageDecoder`](a-image-decoder.md).

**Inheritance**: none.

## Constructor

Cannot be constructed with `new`. `new BitmapFactory()` throws `TypeError`.

## Static methods

| Method | Description |
| --- | --- |
| `BitmapFactory.decodeFile(pathName)` | Synchronously decodes a [`Bitmap`](bitmap.md) from a file path |
| `BitmapFactory.decodeBlob(blob)` | Synchronously decodes a [`Blob`](blob.md); returns `null` if decoding fails |
| `BitmapFactory.decodeBytes(data)` | Synchronously decodes a [`Blob`](blob.md), `ArrayBuffer`, or `ArrayBufferView` (such as `Uint8Array`); returns `null` if decoding fails |

## Examples

```js
const bmp = Bitmap.createBitmap(64, 64, 'argb8888');
const pngBlob = bmp.compress('png');

const decoded = BitmapFactory.decodeBlob(pngBlob);
const bytes = new Uint8Array(await pngBlob.arrayBuffer());
const decoded2 = BitmapFactory.decodeBytes(bytes);
console.log(decoded?.width, decoded2?.height);
```

## Corresponding Android API

`android.graphics.BitmapFactory`.

## See also

- [`Bitmap`](bitmap.md)
- [`AImageDecoder`](a-image-decoder.md)
- [`Blob`](blob.md)
