---
type: reference
native: android.widget.ImageView
status: partial
---

# `ImageView`

**`ImageView`** is a view that shows an image on the screen. What it shows is a [`Drawable`](drawable.md): a decoded image is wrapped in a [`BitmapDrawable`](bitmap-drawable.md), an animated image is an [`AnimatedImageDrawable`](animated-image-drawable.md), and appearances such as a solid color or a gradient work too.

`ImageView` doesn't read files or decode. Decode an image file with [`AImageDecoder`](a-image-decoder.md) first, then write the result to [`drawable`](image-view/drawable.md). How the image is fitted into the view when their aspect ratios differ is decided by [`scaleType`](image-view/scaletype.md).

All of `ImageView`'s own properties are [state](native-classes.md#the-four-kinds-of-members): they can be written while the view is free, and the value you write is read back as is. It has no page values, methods or events of its own. Lengths are in [dp](units.md).

**Inheritance**: `EventTarget` → [`View`](view.md) → `ImageView`

To read an image file, make an image fill or fit inside a view, or play an animated image, see the guide [Showing images](../guides/images.md).

## Constructor

[`ImageView()`](image-view/constructor.md)

Creates a free `ImageView` that shows nothing.

## Instance properties

Also inherits the properties of [`View`](view.md). The inherited properties `ImageView` commonly uses are [`layout`](view/layout.md) (sets the width and height), the four paddings such as `paddingTop`, [`background`](view/background.md) and [`alpha`](view/alpha.md).

What to show:

| Property | Description |
| --- | --- |
| [`drawable`](image-view/drawable.md) | The content to show, any `Drawable` |

How to fit it in the view:

| Property | Description |
| --- | --- |
| [`scaleType`](image-view/scaletype.md) | How to scale and align the image when its aspect ratio differs from the view's |
| [`adjustViewBounds`](image-view/adjustviewbounds.md) | Whether the view's size is adjusted to the image's aspect ratio |
| [`maxWidth`](image-view/maxwidth.md) | The maximum width in dp when the size is adjusted to the image's ratio |
| [`maxHeight`](image-view/maxheight.md) | The maximum height in dp when the size is adjusted to the image's ratio |
| [`cropToPadding`](image-view/croptopadding.md) | Whether the image is drawn only inside the padding |

Color and opacity:

| Property | Description |
| --- | --- |
| [`imageAlpha`](image-view/imagealpha.md) | The opacity of the image, 0 to 1 |
| [`colorFilter`](image-view/colorfilter.md) | Tints the image with a color |

Lining up with text by baseline:

| Property | Description |
| --- | --- |
| [`baseline`](image-view/baseline.md) | How many dp the image's baseline is below the top edge; `null` means no baseline |
| [`baselineAlignBottom`](image-view/baselinealignbottom.md) | Use the bottom edge as the baseline |

## Instance methods

`ImageView` has no methods of its own. It inherits the methods of [`View`](view.md), such as [`measure()`](view/measure.md) and [`animate()`](view/animate.md).

## Events

`ImageView` has no events of its own. The ones in common use are these inherited from [`View`](view.md):

| Event | Dispatched when |
| --- | --- |
| [`click`](view/click-event.md) | The user taps the image |
| [`layoutchange`](view/layoutchange-event.md) | The position or size changed, for example after switching to an image of a different size |

## The view's size and the image's size

When an `ImageView`'s width and height are `'wrapContent'`, the view's size is decided by the image, and how large one pixel of the image is on the screen is decided by the [`density`](bitmap/density.md) of the [`Bitmap`](bitmap.md):

- `density` is `null` (this is the case for an image from [`AImageDecoder.decodeBitmap()`](a-image-decoder/decodebitmap.md)): one pixel of the image is one pixel on the screen. On a Pixel 6, 1 dp is 2.625 pixels, so an image 40 pixels wide is laid out at 15.24 dp.
- `density` is 160: one pixel of the image is 1 dp.

When the width and height are fixed dp values, the view's size has nothing to do with the image, and the image is fitted into the view according to `scaleType`.

## Examples

### Showing an image from the project

Starting from an empty app, show `assets/images/cover.jpg` at the top of the activity, filling the width and 200 dp high.

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';

  const cover = new ImageView();
  cover.layout = { width: 'matchParent', height: 200 };
  cover.scaleType = 'centerCrop';
  root.addView(cover);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
  });

  // The file is the project's assets/images/cover.jpg
  const bitmap = await AImageDecoder.decodeBitmap('images/cover.jpg');
  cover.drawable = new BitmapDrawable(bitmap);
});
```

**Effect**

- As soon as the activity appears, there is a blank area 200 dp high below the status bar.
- When decoding finishes, the image appears in this area, enlarged to fill it with its aspect ratio kept, and the excess is cropped.

### Tinting an icon

```js
const icon = new ImageView();
icon.layout = { width: 24, height: 24 };
icon.colorFilter = { color: '#3366cc' };
console.log(icon.colorFilter?.mode);
```

**Result**: The console prints `srcAtop`. After `icon` is put in an activity and shows an icon, the opaque parts of the icon are drawn in blue.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new ImageView(context)` | `new ImageView()` |
| `iv.setImageDrawable(d)` / `getDrawable()` | `iv.drawable = d` / `iv.drawable` |
| `iv.setImageBitmap(bitmap)` | `iv.drawable = new BitmapDrawable(bitmap)` |
| `iv.setScaleType(ImageView.ScaleType.CENTER_CROP)` | `iv.scaleType = 'centerCrop'` |
| `iv.setAdjustViewBounds(true)` | `iv.adjustViewBounds = true` |
| `iv.setMaxWidth(px)` | `iv.maxWidth = 120` (dp) |
| `iv.setImageAlpha(128)` | `iv.imageAlpha = 0.5` |
| `iv.setColorFilter(Color.BLUE)` | `iv.colorFilter = { color: '#0000ff' }` |
| `iv.setColorFilter(color, PorterDuff.Mode.MULTIPLY)` | `iv.colorFilter = { color, mode: 'multiply' }` |
| `iv.clearColorFilter()` | `iv.colorFilter = null` |
| `iv.setBaseline(px)` / `iv.setBaseline(-1)` | `iv.baseline = 8` (dp) / `iv.baseline = null` |
| `iv.setBaselineAlignBottom(true)` | `iv.baselineAlignBottom = true` |

## See also

- [Showing images](../guides/images.md): reading image files, scaling, animated images, images downloaded from the network
- [`AImageDecoder`](a-image-decoder.md): decodes an image file into a `Bitmap` or `Drawable`
- [`BitmapDrawable`](bitmap-drawable.md): wraps a `Bitmap` into a `Drawable` that can be shown
- [`AnimatedImageDrawable`](animated-image-drawable.md): animated images
- [`View`](view.md): width and height, padding, the click event
