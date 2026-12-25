---
type: reference
native: "android.graphics.Bitmap#setPixel"
---

# `Bitmap`: `setPixel()` method

The **`setPixel()`** method changes one pixel of the image to a given color.

## Syntax

```
setPixel(x, y, color)
```

### Parameters

**`x`**

An integer, the column the pixel is in, in pixels. 0 is the leftmost column, and the maximum is [`width`](width.md) − 1. A fraction has its fractional part dropped, and a number in a string is converted as usual.

**`y`**

An integer, the row the pixel is in, in pixels. 0 is the top row, and the maximum is [`height`](height.md) − 1.

**`color`**

A color string, such as `'#ff0000'` or `'rgba(0, 0, 255, 0.5)'`; see [Colors](../colors.md) for how it is written. The color is stored as written, not multiplied by alpha: after writing `'#0000ff80'`, [`getPixel()`](getpixel.md) reads back `'#0000ff80'`.

### Return value

None (`undefined`). The method is synchronous: when it returns, the pixel has been changed.

### Exceptions

Every error message starts with `Failed to execute 'setPixel' on 'Bitmap': `; only the second half is written below.

**`TypeError`**

- Too few arguments: `3 arguments required, but only 2 present.`
- A coordinate is not a finite number: `expected a finite number, got "a"`.
- The color is invalid: `"reddish" is not a valid color`.

**`RangeError`**

A coordinate is outside the image, including negative numbers: `(4, 0) is outside the bitmap (4 × 3)`.

**`DOMException` (`NoModificationAllowedError`)**

The image can't be changed ([`isMutable`](ismutable.md) is `false`): `the bitmap is immutable; copy({ isMutable: true }) it first`.

**`DOMException` (`InvalidStateError`)**

- The image has already been [`recycle()`](recycle.md)d: `the bitmap has been recycled`.
- The image is in graphics memory ([`config`](config.md) is `'hardware'`): `the pixels of a bitmap with config 'hardware' cannot be changed`.

## Description

- To change a whole block of pixels, write them at once with [`setPixels()`](setpixels.md); to change the whole image to one color, use [`eraseColor()`](erasecolor.md).
- Information the image can't store is lost when written: an image whose `config` is `'rgb565'` has no alpha; in an image whose [`isPremultiplied`](ispremultiplied.md) is `true`, a pixel with alpha 0 keeps no color and reads back as `'#00000000'`.
- To change an image that can't be changed (one that was decoded, for example), first [`copy()`](copy.md) it into one that can: `copy({ isMutable: true })`.
- When the image is being shown in a view on an activity (an `ImageView`'s image, a view's background or foreground, including inside another drawable), the views showing it redraw by themselves after the change: the next frame on screen has the new pixels, with no need to tell the views.

## Examples

```js
const bitmap = Bitmap.createBitmap({ width: 4, height: 3 });
bitmap.setPixel(0, 0, '#00ff00');
bitmap.setPixel(1, 0, '#0000ff80');
console.log(bitmap.getPixel(0, 0), bitmap.getPixel(1, 0), bitmap.getPixel(2, 0));
```

**Result**: The console prints `#00ff00 #0000ff80 #00000000`. The pixels that weren't changed are still the blank image's original full transparency.

```js
const decoded = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
try {
  decoded.setPixel(0, 0, '#ffffff');
} catch (err) {
  console.log(err.name);
}
const editable = decoded.copy({ isMutable: true });
editable.setPixel(0, 0, '#ffffff');
console.log(editable.getPixel(0, 0), decoded.getPixel(0, 0));
```

**Result**: The console first prints `NoModificationAllowedError`: a decoded image can't be changed by default. Then it prints `#ffffff #ff0000`: the copy is what changed, and the original image stays the same.

## Corresponding Android API

`Bitmap.setPixel(int x, int y, int color)`. Java's color is an ARGB integer; here it is a color string. For an image that can't be changed Java throws `IllegalStateException`, and for out-of-bounds coordinates it throws `IllegalArgumentException`; here these are `NoModificationAllowedError` and `RangeError` respectively. Java doesn't tell the views showing the image that its pixels changed, and you call `invalidate()` yourself; here you don't.

## See also

- [Colors](../colors.md): how a color string is written
- [`getPixel()`](getpixel.md): reads one pixel
- [`setPixels()`](setpixels.md): changes a block at once
- [`isMutable`](ismutable.md): whether the image can be changed
