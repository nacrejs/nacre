---
type: reference
native: android.graphics.Bitmap
---

# `Bitmap`

**`Bitmap`** represents an in-memory image buffer of `width × height` pixels. It supports single-pixel and bulk RGBA access, scaling, copying, synchronous encoding to a `Blob`, and explicit memory recycling.

`Bitmap` is not a view. Dimensions and coordinates are in pixels (px), and single-pixel colors are 32-bit ARGB integers (see [`Color`](color.md)). Display it via [`ImageView.setImageBitmap()`](image-view.md) or wrap it in a [`BitmapDrawable`](bitmap-drawable.md).

**Inheritance**: none.

See [Displaying images](../guides/images.md) for decoding and display patterns.

## Constructor

Cannot be constructed with `new`. `new Bitmap()` throws `TypeError`.

Obtain instances from [`Bitmap.createBitmap()`](#static-methods), [`Bitmap.createScaledBitmap()`](#static-methods), [`AImageDecoder.decodeBitmap()`](a-image-decoder.md), or [`BitmapFactory`](bitmap-factory.md).

## Static properties

| Constant | Description |
| --- | --- |
| `Bitmap.DENSITY_NONE` | Indicates no density specified (`0`) |

## Static methods

| Method | Description |
| --- | --- |
| `Bitmap.createBitmap(width, height, config)` | Creates a mutable blank bitmap with the given pixel dimensions and `BitmapConfig` |
| `Bitmap.createScaledBitmap(src, dstWidth, dstHeight, filter)` | Creates a scaled bitmap; `filter` enables bilinear filtering |

`BitmapConfig` values: `'argb8888'`, `'rgb565'`, `'alpha8'`, `'argb4444'`, `'rgbaF16'`, `'rgba1010102'`, `'hardware'`.

## Instance properties

| Property | Description |
| --- | --- |
| `width` | Width in px |
| `height` | Height in px |
| `config` | Pixel format (`BitmapConfig \| null`); writable with a `BitmapConfig` |
| `density` | Pixel density (DPI) |
| `hasAlpha` | Whether the bitmap has an alpha channel |
| `isMutable` <small>read-only</small> | Whether pixels can be modified |
| `isPremultiplied` <small>read-only</small> | Whether RGB channels are premultiplied by alpha |
| `isRecycled` <small>read-only</small> | Whether `recycle()` has freed the pixel buffer |
| `byteCount` <small>read-only</small> | Bytes used by pixel data |
| `allocationByteCount` <small>read-only</small> | Bytes allocated for pixel storage |

## Instance methods

| Method | Description |
| --- | --- |
| `getPixel(x, y)` | Reads the 32-bit ARGB integer color at `(x, y)` |
| `setPixel(x, y, color)` | Writes the 32-bit ARGB integer color at `(x, y)` |
| `eraseColor(c)` | Fills the entire bitmap with the 32-bit ARGB integer color `c` |
| `getPixels(rect?)` | Asynchronously reads RGBA bytes for the bitmap or sub-rect (`Promise<Uint8ClampedArray>`) |
| `setPixels(data, rect?)` | Asynchronously writes RGBA bytes from an `ArrayBuffer` or `ArrayBufferView` (`Promise<void>`) |
| `copy(config, isMutable)` | Copies into a new `Bitmap` with the given `BitmapConfig` and mutability |
| `compress(format, quality?)` | Synchronously encodes to a [`Blob`](blob.md); `format` supports `'jpeg'`, `'png'`, `'webpLossy'`, `'webpLossless'` (Android 11+ for WebP variants); `quality` is an integer `0..100` (defaults to `92`, truncated toward zero; out-of-range throws `RangeError`, non-finite throws `TypeError`) |
| `hasMipMap()` / `setHasMipMap(hasMipMap)` | Gets or sets mipmap generation |
| `recycle()` | Immediately frees the underlying pixel memory |

## Bulk pixel layout and errors

`rect` in `getPixels(rect?)` and `setPixels(data, rect?)` accepts:

- [`Rect`](rect.md) or `{ left, top, right, bottom }`
- `{ x, y, width, height }`
- `undefined` or `null` for the entire bitmap

Each pixel uses 4 unpremultiplied bytes in `R, G, B, A` order (`0..255`).

Rejection reasons:

- Recycled bitmap or `config === 'hardware'`: rejects with `DOMException` (`InvalidStateError`).
- `setPixels()` on an immutable bitmap: rejects with `DOMException` (`NoModificationAllowedError`).
- Out-of-bounds `rect`, non-positive dimensions, or `data.byteLength !== width * height * 4`: rejects with `RangeError`.

## Examples

```js
const bmp = Bitmap.createBitmap(64, 64, 'argb8888');
const canvas = new Canvas(bmp);
canvas.drawColor(Color.WHITE);

const pngBlob = bmp.compress('png');
const jpgBlob = bmp.compress('jpeg', 85);
console.log(pngBlob.type, jpgBlob.size);
```

## Corresponding Android API

`android.graphics.Bitmap`.

## See also

- [`AImageDecoder`](a-image-decoder.md)
- [`BitmapFactory`](bitmap-factory.md)
- [`BitmapDrawable`](bitmap-drawable.md)
- [`Canvas`](canvas.md)
- [`Color`](color.md)
