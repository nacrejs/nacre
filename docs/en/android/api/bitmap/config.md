---
type: reference
native: "android.graphics.Bitmap#getConfig"
---

# `Bitmap`: `config` property

The **`config`** read-only property is the image's pixel format: how many bytes each pixel takes, which color channels are stored, and which kind of memory it is in.

## Value

One of these strings, or `null`:

| Value | Format |
| --- | --- |
| `'argb8888'` | 4 bytes per pixel: 8 bits each for red, green, blue and alpha |
| `'rgb565'` | 2 bytes per pixel, no alpha: 5 bits red, 6 bits green, 5 bits blue |
| `'argb4444'` | 2 bytes per pixel: 4 bits for each of the four channels |
| `'alpha8'` | 1 byte per pixel, alpha only |
| `'rgbaF16'` | 8 bytes per pixel: each of the four channels is a 16-bit float |
| `'rgba1010102'` | 4 bytes per pixel: 10 bits each for red, green and blue, 2 bits for alpha. Only from Android 13 |
| `'hardware'` | The pixels are in graphics memory. It can't be changed, and [`getPixel()`](getpixel.md) and [`getPixels()`](getpixels.md) can't read it; [`copy()`](copy.md) it to `'argb8888'` to read and write pixels. [`compress()`](compress.md) can encode it directly |
| `null` | None of the above |

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Which format you get when decoding is decided by the image file and the `allocator` and `memorySizePolicy` of [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md). On a Pixel 6 (Android 17): `allocator: 'software'` decoding a PNG gives `'argb8888'`; `allocator: 'hardware'` gives `'hardware'`; `memorySizePolicy: 'lowRam'` decoding an opaque PNG gives `'rgb565'`. When `allocator` isn't written, the system decides.
- The format doesn't change, and there is no change notification.

## Examples

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'hardware' });
if (bitmap.config === 'hardware') {
  console.log('Pixels are not readable');
}
```

**Result**: The console prints `Pixels are not readable`.

```js
const small = await AImageDecoder.decodeBitmap('images/halves.png', {
  allocator: 'software',
  memorySizePolicy: 'lowRam',
});
console.log(small.config, small.byteCount);
```

**Result**: When `assets/images/halves.png` is a 40 × 30 opaque PNG, the console prints `rgb565 2400`: 2 bytes per pixel.

## Corresponding Android API

`Bitmap.getConfig()`. `Bitmap.Config.ARGB_8888` is written `'argb8888'`, `Bitmap.Config.RGBA_F16` is written `'rgbaF16'`, and so on.

## See also

- [`byteCount`](bytecount.md): how many bytes the pixel data takes
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md): choose the format when decoding
