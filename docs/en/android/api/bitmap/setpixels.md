---
type: reference
native: "android.graphics.Bitmap#setPixels"
---

# `Bitmap`: `setPixels()` method

The **`setPixels()`** method writes a byte array into a rectangular area of the image, replacing the pixels that were there. Without an area it writes the whole image.

## Syntax

```
setPixels(data)
setPixels(data, rect)
```

### Parameters

**`data`**

The pixels to write, a `Uint8ClampedArray` or a `Uint8Array`. The format is the same as what [`getPixels()`](getpixels.md) reads, see [Pixel data](../bitmap.md#pixel-data): each pixel is four bytes, red, green, blue and alpha in that order, the color components are not multiplied by alpha, and the rows follow one after another. The length must be exactly the area's width × height × 4.

`data` is copied at the call: changing `data` after the call doesn't change what is written into the image.

**`rect`** <small>optional</small>

The area to write, `{ x, y, width, height }`, in pixels, written the same way as `getPixels()`'s `rect`: all four members are required, and the area must lie entirely inside the image.

When it isn't passed, or is `null` or `undefined`, the whole image is written.

### Return value

A `Promise` that fulfills with `undefined` once the pixels are written. After it fulfills, [`getPixel()`](getpixel.md) and `getPixels()` read the new pixels.

### Exceptions

Nothing is thrown on the spot. In the cases below the `Promise` is rejected, and each error message starts with `Failed to execute 'setPixels' on 'Bitmap': `; only the second half is written below.

**`TypeError`**

- `data` is not passed: `1 argument required, but only 0 present.`
- `data` is not a `Uint8ClampedArray` or a `Uint8Array`, for example a plain array: `data: expected a Uint8ClampedArray or a Uint8Array, got Array`.
- `rect` is not an object, is missing a member, or has a member that is not a finite number; the errors are the same as for `getPixels()`, for example `rect: required member height is undefined.`

**`RangeError`**

- The width or height of `rect` is not greater than 0: `rect.width: expected an integer greater than 0, got 0`.
- The area goes beyond the image, including a negative `x` or `y`: `the area (1, 0, 2 × 1) is outside the bitmap (2 × 2)`.
- `data` has the wrong length: `data holds 3 bytes, but the area (2 × 2) needs 16 (width × height × 4)`.

**`DOMException` (`NoModificationAllowedError`)**

The image can't be changed ([`isMutable`](ismutable.md) is `false`): `the bitmap is immutable; copy({ isMutable: true }) it first`.

**`DOMException` (`InvalidStateError`)**

- The image has already been [`recycle()`](recycle.md)d: `the bitmap has been recycled`.
- The image is in graphics memory ([`config`](config.md) is `'hardware'`): `the pixels of a bitmap with config 'hardware' cannot be changed`.

## Description

- The pixels are written in the background, and the UI keeps responding while you wait.
- Until the returned `Promise` settles, this image's [`recycle()`](recycle.md) throws `InvalidStateError`.
- Colors are written as values not multiplied by alpha: after writing a semi-transparent blue `0, 0, 255, 128`, `getPixel()` reads back `'#0000ff80'`.
- Information the image can't store is lost when written: an image whose `config` is `'rgb565'` has no alpha; in an image whose [`isPremultiplied`](ispremultiplied.md) is `true`, a pixel with alpha 0 keeps no color and reads back as `0, 0, 0, 0`.
- To change an image that can't be changed (one that was decoded, for example), first [`copy()`](copy.md) it into one that can: `copy({ isMutable: true })`.
- When the image is being shown in a view on an activity (an `ImageView`'s image, a view's background or foreground, including inside another drawable), the views showing it redraw by themselves after the write: the next frame after the `Promise` is fulfilled has the new pixels on screen, with no need to tell the views.

## Examples

```js
const canvas = Bitmap.createBitmap({ width: 2, height: 2 });
await canvas.setPixels(new Uint8ClampedArray([
  255, 0, 0, 255,   0, 255, 0, 255,
  0, 0, 255, 255,   0, 0, 0, 0,
]));
console.log(canvas.getPixel(0, 0), canvas.getPixel(1, 0), canvas.getPixel(0, 1), canvas.getPixel(1, 1));
```

**Result**: The console prints `#ff0000 #00ff00 #0000ff #00000000`: red at top left, green at top right, blue at bottom left, fully transparent at bottom right.

```js
const canvas = Bitmap.createBitmap({ width: 2, height: 2 });
canvas.eraseColor('#ff0000');
const white = new Uint8Array([255, 255, 255, 255]);
const done = canvas.setPixels(white, { x: 1, y: 1, width: 1, height: 1 });
white.fill(0);
await done;
console.log(canvas.getPixel(0, 0), canvas.getPixel(1, 1));
```

**Result**: The console prints `#ff0000 #ffffff`. Only the bottom-right pixel turned white; setting `white` to all zeros after the call doesn't change what was written.

## Corresponding Android API

`Bitmap.setPixels(int[] pixels, int offset, int stride, int x, int y, int width, int height)`. The differences:

- Java takes an `int[]` with one ARGB integer per pixel; here it takes a `Uint8ClampedArray` or `Uint8Array` with four bytes per pixel, in the order red, green, blue, alpha.
- There is no `offset` or `stride`: in the array each row follows straight after the previous one.
- The area is written as a `rect` object, and leaving it out means the whole image.
- Java writes synchronously on the calling thread; here it writes in the background and returns a `Promise`.
- Java doesn't tell the views showing the image that its pixels changed, and you call `invalidate()` yourself; here you don't.
- Java throws `IllegalStateException` for an image that can't be changed, an image in graphics memory and a released image; here the first is `NoModificationAllowedError` and the other two are `InvalidStateError`. For an out-of-bounds area Java throws `IllegalArgumentException`; here it is `RangeError`.

## See also

- [Pixel data](../bitmap.md#pixel-data): the array's format
- [`getPixels()`](getpixels.md): reads an array of the same format
- [`setPixel()`](setpixel.md): changes one pixel
- [`isMutable`](ismutable.md): whether the image can be changed
