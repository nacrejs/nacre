---
type: reference
native: android.graphics.drawable.BitmapDrawable
status: partial
---

# `BitmapDrawable`

**`BitmapDrawable`** is a [`Drawable`](drawable.md) that draws a [`Bitmap`](bitmap.md). Write it to an [`ImageView`](image-view.md)'s [`drawable`](image-view/drawable.md), or to any view's [`background`](view/background.md) or `foreground`, and that image is drawn on the view.

How large the image naturally is on the screen is decided together by the `Bitmap`'s [`density`](bitmap/density.md) and the screen density of the activity that shows it: when `density` is 160, one pixel of the image is 1 dp, and when it is `null`, one pixel is one pixel on the screen. After the user changes the system's display size, the runtime recalculates with the new density, and your code doesn't need to handle it.

All of `BitmapDrawable`'s properties are state: the value you write is read back as is, no matter which view it is used on. The same `BitmapDrawable` can be written to several views at once; if you later change its properties, what every view shows follows. It is not a view and isn't either free or attached.

**Inheritance**: `EventTarget` → [`Drawable`](drawable.md) → `BitmapDrawable`

To read an image file and show it, see the guide [Showing images](../guides/images.md).

## Constructor

[`BitmapDrawable()`](bitmap-drawable/constructor.md)

Creates a `BitmapDrawable` from a `Bitmap`. [`AImageDecoder.decodeDrawable()`](a-image-decoder/decodedrawable.md) also returns a `BitmapDrawable` for a static image.

## Instance properties

Also inherits [`alpha`](drawable/alpha.md) (the opacity, 0 to 1) and [`colorFilter`](drawable/colorfilter.md) (a tint with one color) from [`Drawable`](drawable.md).

| Property | Description |
| --- | --- |
| [`bitmap`](bitmap-drawable/bitmap.md) | The image it draws |
| [`gravity`](bitmap-drawable/gravity.md) | Whether the image is stretched to fill, or at its own size against an edge or centered |
| [`tileModeX`](bitmap-drawable/tilemodex.md) | Whether and how it tiles horizontally |
| [`tileModeY`](bitmap-drawable/tilemodey.md) | Whether and how it tiles vertically |
| [`isFilterBitmap`](bitmap-drawable/isfilterbitmap.md) | Whether it interpolates when scaling |
| [`isAntiAlias`](bitmap-drawable/isantialias.md) | Whether the edges are smooth when drawn rotated or slanted |
| [`isAutoMirrored`](bitmap-drawable/isautomirrored.md) | Whether it is drawn flipped left to right when the view lays out right to left |

## Instance methods

`BitmapDrawable` has no methods of its own.

## Events

`BitmapDrawable` doesn't dispatch events.

## Examples

### Showing an image from the project

```js
application.addEventListener('activitycreate', async (e) => {
  const logo = new ImageView();
  logo.layout = { width: 96, height: 96 };
  e.activity.contentView = logo;

  // The file is the project's assets/images/logo.png
  const bitmap = await AImageDecoder.decodeBitmap('images/logo.png');
  logo.drawable = new BitmapDrawable(bitmap);
});
```

**Effect**: When decoding finishes, `logo.png` shows in the 96 × 96 dp view on the activity, scaled with its aspect ratio kept to just fit in the view.

### Tiling as a background

```js
const tile = await AImageDecoder.decodeBitmap('images/pattern.png');
tile.density = 160;
const pattern = new BitmapDrawable(tile);
pattern.tileModeX = 'repeat';
pattern.tileModeY = 'repeat';

const panel = new LinearLayout();
panel.background = pattern;
```

**Effect**: After `panel` is put in an activity, `pattern.png` covers the whole background at 1 dp per pixel.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new BitmapDrawable(getResources(), bitmap)` | `new BitmapDrawable(bitmap)` |
| `d.setBitmap(bitmap)` (from Android 12) / `getBitmap()` | `d.bitmap = bitmap` / `d.bitmap` |
| `d.setTileModeX(Shader.TileMode.REPEAT)` | `d.tileModeX = 'repeat'` |
| `d.setTileModeXY(Shader.TileMode.REPEAT, Shader.TileMode.REPEAT)` | `d.tileModeX = 'repeat'; d.tileModeY = 'repeat'` |
| `d.setFilterBitmap(false)` / `isFilterBitmap()` | `d.isFilterBitmap = false` / `d.isFilterBitmap` |
| `d.setGravity(Gravity.CENTER)` | `d.gravity = ['centerHorizontal', 'centerVertical']` |
| `d.setAntiAlias(true)` / `hasAntiAlias()` | `d.isAntiAlias = true` / `d.isAntiAlias` |
| `d.setAutoMirrored(true)` | `d.isAutoMirrored = true` |
| `d.setAlpha(128)` | `d.alpha = 0.5` |

JS doesn't pass `Resources`. The image is scaled according to the density of the activity that shows it.

## See also

- [`Bitmap`](bitmap.md): the image it draws, whose `density` decides how large it naturally is
- [`ImageView`](image-view.md): shows it
- [`Drawable`](drawable.md): the `alpha` all `Drawable`s share
- [Setting backgrounds, rounded corners, borders and shadows](../guides/appearance.md): other ways to write a background
- [Showing images](../guides/images.md)
