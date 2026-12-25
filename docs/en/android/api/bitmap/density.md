---
type: reference
native: "android.graphics.Bitmap#setDensity"
---

# `Bitmap`: `density` property

The **`density`** property is how many pixels per inch this image has. The [`BitmapDrawable`](../bitmap-drawable.md) that shows it uses it to work out how large one pixel of the image is on the screen.

## Value

An integer greater than 0, or `null`.

- Readable: yes.
- Writable: yes.
- An image decoded by [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) is `null`.
- `null`: not set. One pixel of the image is one pixel on the screen, and the image's size on the screen varies with the phone's screen density.
- `160`: one pixel of the image is 1 [dp](../units.md).
- Other numbers are converted proportionally: `density / 160` pixels of the image are 1 dp. For example with `480`, 3 pixels are 1 dp, and an image 300 pixels wide is shown at 100 dp.

What it decides is the image's own size: how large an [`ImageView`](../image-view.md) is when its width and height are `'wrapContent'`, and how large the image is drawn when [`scaleType`](../image-view/scaletype.md) is a value that doesn't scale, such as `'center'` or `'matrix'`. When the `ImageView`'s width and height are fixed dp values and `scaleType` is a value that scales to the view's size, such as `'fitCenter'` or `'centerCrop'`, the image's size on the screen has nothing to do with `density`.

Measured on a Pixel 6 (Android 17, where 1 dp is 2.625 pixels), an image 40 pixels wide put in an `ImageView` with a width of `'wrapContent'`:

| `density` | The width the view is laid out at |
| --- | --- |
| `160` | 40 dp |
| `null` | 15.24 dp (40 screen pixels) |

After the user changes the display size in the system settings, the `160` one is still 40 dp, and the `null` one is still 40 screen pixels, which converts to a different number of dp.

It is recommended to set `density` before handing the image to a `BitmapDrawable`.

### Invalid values

- Not a finite number (`'abc'`, `NaN`): throws `TypeError`, for example `density: expected a finite number, got "abc"`.
- 0 or a negative number: throws `RangeError`, for example `density: expected an integer greater than 0, got 0`. To mean "not set", write `null`, not 0.
- After a throw the value doesn't change. A number in a string is converted as usual: `'480'` gives 480; a fraction has its fractional part dropped. `undefined` is the same as `null`.

## Examples

```js
// An icon the design made at 3x: 96 pixels wide, to be shown at 32 dp
const bitmap = await AImageDecoder.decodeBitmap('images/icon@3x.png');
bitmap.density = 480;
const icon = new ImageView();
icon.layout = { width: 'wrapContent', height: 'wrapContent' };
icon.drawable = new BitmapDrawable(bitmap);
console.log(bitmap.density);
```

**Result**: The console prints `480`. After being put in an activity, `icon` is 32 dp wide.

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png');
console.log(bitmap.density);
bitmap.density = 160;
bitmap.density = null;
console.log(bitmap.density);
```

**Result**: The console prints `null`, then `null`.

## Corresponding Android API

`Bitmap.setDensity(int)` and `getDensity()`. Java uses `Bitmap.DENSITY_NONE` (0) for not set; here it is `null`, and writing 0 throws `RangeError`.

## See also

- [`BitmapDrawable`](../bitmap-drawable.md): shows the image according to `density`
- [Units](../units.md): dp and screen pixels
- [Showing images](../../guides/images.md)
