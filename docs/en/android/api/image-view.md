---
type: reference
native: android.widget.ImageView
---

# `ImageView`

**`ImageView`** displays a [`Bitmap`](bitmap.md) or any [`Drawable`](drawable.md) on screen. Pixel dimension properties (`maxWidth`, `maxHeight`) are in native pixels (px).

**Inheritance**: [`EventTarget`](event-target.md) → [`View`](view.md) → `ImageView`

See [Displaying images](../guides/images.md) for decoding and sizing examples.

## Constructor

```js
new ImageView(activity)
```

- `activity`: an [`Activity`](activity.md) instance.

## Instance properties

Also inherits [`View`](view.md) properties such as `layoutParams`, `background`, and `alpha`.

| Property | Description |
| --- | --- |
| `drawable` | Current [`Drawable`](drawable.md) or `null` |
| `scaleType` | Scaling mode (`ImageViewScaleType`): `'center'`, `'centerCrop'`, `'centerInside'`, `'fitCenter'` (default), `'fitEnd'`, `'fitStart'`, `'fitXy'`, or `'matrix'` |
| `adjustViewBounds` | Whether to adjust view bounds to match the drawable aspect ratio (note: Android resets `scaleType` to `'fitCenter'` when `adjustViewBounds` is set to `true`, so set `adjustViewBounds` before `scaleType`) |
| `maxWidth` | Maximum width in px when `adjustViewBounds` is enabled |
| `maxHeight` | Maximum height in px when `adjustViewBounds` is enabled |
| `cropToPadding` | Whether to clip the image to the view padding, default `false` |
| `imageAlpha` | Image opacity as an integer `0..255` |
| `imageTintList` | Image tint [`ColorStateList`](color-state-list.md) or `null` |

## Instance methods

Also inherits [`View`](view.md) methods.

| Method | Description |
| --- | --- |
| `setImageBitmap(bitmap)` | Sets a [`Bitmap`](bitmap.md) to display (`null` clears) |
| `setImageDrawable(drawable)` | Sets a [`Drawable`](drawable.md) to display (`null` clears) |

## Examples

```js
const img = new ImageView(activity);
img.adjustViewBounds = true;
img.scaleType = 'centerCrop';
img.imageAlpha = 200;
img.imageTintList = ColorStateList.valueOf(Color.CYAN);
img.setImageBitmap(bitmap);
```

## Corresponding Android API

`android.widget.ImageView`.

## See also

- [`View`](view.md)
- [`Drawable`](drawable.md)
- [`Bitmap`](bitmap.md)
- [`AImageDecoder`](a-image-decoder.md)
- [`ColorStateList`](color-state-list.md)
- [Displaying images](../guides/images.md)
