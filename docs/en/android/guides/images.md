# Displaying images

This guide explains how to decode image files with [`AImageDecoder`](../api/a-image-decoder.md) and display them in [`ImageView`](../api/image-view.md): bundled `assets/`, network downloads, local files, animations, downsampling, pixel access, and memory recycling.

## Recommended practices

- **Display images in two steps: decode first, then assign to `ImageView`.** `ImageView` does not read files directly. [`AImageDecoder.decodeBitmap()`](../api/a-image-decoder.md) decodes asynchronously and resolves to a [`Bitmap`](../api/bitmap.md), which you pass to `img.setImageBitmap(bitmap)` or wrap in a [`BitmapDrawable`](../api/bitmap-drawable.md) via `img.setImageDrawable(...)`.
- **Place bundled images under `assets/`** and pass asset-relative paths when decoding.
- **Set explicit `ImageView` size and [`scaleType`](../api/image-view.md)**: `'centerCrop'` for photos/covers and `'fitCenter'` (default) for icons or full-bleed artwork.
- **Downsample large images.** Use `targetSize` or `targetSampleSize` to decode close to the view's pixel dimensions.
- **Decode animations with [`AImageDecoder.decodeDrawable()`](../api/a-image-decoder.md)** and call `start()`.

## First example

Display `assets/images/cover.jpg` at the top of a page with a caption below it.

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const page = new LinearLayout(activity);
  page.orientation = 'vertical';

  const px = (dp) => Math.round(dp * activity.density);

  // 1. Create the view and set pixel dimensions: full width, 200 dp tall
  const cover = new ImageView(activity);
  cover.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, px(200));
  // 2. Scale proportionally to fill and crop excess edges
  cover.scaleType = 'centerCrop';

  const caption = new TextView(activity);
  caption.text = 'Featured this week';
  caption.textSize = px(16);
  caption.setPadding(px(16), px(8), 0, 0);

  page.addView(cover);
  page.addView(caption);
  activity.setContentView(page);

  // 3. Decode from <project>/assets/images/cover.jpg
  const bitmap = await AImageDecoder.decodeBitmap('images/cover.jpg');
  // 4. Display in ImageView
  cover.setImageBitmap(bitmap);
});
```

## Reading bundled `assets/` images

Files placed in the project's `assets/` directory are packaged into the app. Pass a path relative to `assets/` (or prefix with `application.fileSystem.assets`):

| File location in project | Decode path |
| --- | --- |
| `assets/logo.png` | `'logo.png'` |
| `assets/images/cover.jpg` | `'images/cover.jpg'` |

Check format support with [`AImageDecoder.isMimeTypeSupported()`](../api/a-image-decoder.md). Missing files or corrupt data reject with `DOMException` (`NotFoundError` or `EncodingError`):

```js
try {
  const bitmap = await AImageDecoder.decodeBitmap('images/cover.jpg');
  photo.setImageBitmap(bitmap);
} catch (err) {
  console.log('Decode failed: ' + err.name);
  photo.setImageDrawable(new ColorDrawable(Color.LTGRAY));
}
```

## Fitting images with different aspect ratios

[`ImageView.scaleType`](../api/image-view.md) controls how the image fits inside the view:

| Desired behavior | `scaleType` |
| --- | --- |
| Fill view and crop excess (photos, avatars) | `'centerCrop'` |
| Fit entire image centered (default) | `'fitCenter'` |
| Fit entire image without scaling up smaller images | `'centerInside'` |
| Stretch to fill view bounds | `'fitXy'` |

```js
const px = (dp) => Math.round(dp * activity.density);
photo.layoutParams = new LinearLayoutParams(px(64), px(64));
photo.scaleType = 'centerCrop';
```

To keep the image inside the view padding, call `setPadding(...)` and set [`cropToPadding`](../api/image-view.md) to `true`.

## Matching view height to image aspect ratio

Enable [`adjustViewBounds`](../api/image-view.md) so the view resizes to match the image's aspect ratio. Because Android's `ImageView` resets `scaleType` to `'fitCenter'` when `adjustViewBounds` is set to `true`, set `adjustViewBounds` before `scaleType` if you change both:

```js
photo.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
photo.adjustViewBounds = true;
photo.maxWidth = Math.round(200 * activity.density);
```

## Decoding at display size

Read pixel dimensions first with [`AImageDecoder.decodeHeader()`](../api/a-image-decoder.md), then compute `targetSampleSize`:

```js
async function decodeForView(path, widthPx, heightPx) {
  const info = await AImageDecoder.decodeHeader(path);
  const sample = Math.max(1, Math.floor(Math.min(info.width / widthPx, info.height / heightPx)));
  return AImageDecoder.decodeBitmap(path, { targetSampleSize: sample });
}

const sizePx = Math.round(120 * activity.density);
photo.layoutParams = new LinearLayoutParams(sizePx, sizePx);
photo.scaleType = 'centerCrop';
const bitmap = await decodeForView('images/photo.jpg', sizePx, sizePx);
photo.setImageBitmap(bitmap);
```

- `decodeHeader()` inspects only the image header without decoding pixels.
- `targetSampleSize: n` decodes at `1/n` of the original width and height; `targetSize: { width, height }` sets exact target pixels. The two options are mutually exclusive.

## Decoding a cropped region

Pass a [`Rect`](../api/rect.md) or `{ left, top, right, bottom }` in pixels to `crop`:

```js
const right = await AImageDecoder.decodeBitmap('images/halves.png', {
  crop: new Rect(20, 0, 40, 30),
  allocator: 'software',
});
console.log(right.width, right.height); // 20 30
```

## Displaying network or local file images

`AImageDecoder` accepts [`Blob`](../api/blob.md), `ArrayBuffer`, and `ArrayBufferView` (such as `Uint8Array`):

```js
const res = await fetch('https://example.com/images/banner.jpg');
if (!res.ok) throw new Error('HTTP ' + res.status);
const bitmap = await AImageDecoder.decodeBitmap(await res.blob());
photo.setImageBitmap(bitmap);
```

For files stored via [`application.fileSystem`](../api/file-system.md), pass either the absolute file path or bytes from `readBytes()`:

```js
const fs = application.fileSystem;
const bytes = await fs.readBytes(fs.cache + '/avatar.jpg');
const bitmap = await AImageDecoder.decodeBitmap(bytes);
photo.setImageBitmap(bitmap);
```

For synchronous decoding from files or memory, use `decodeFile()`, `decodeBlob()`, or `decodeBytes()` on [`BitmapFactory`](../api/bitmap-factory.md).

## Playing animated images

Decode GIF or animated WebP files with [`AImageDecoder.decodeDrawable()`](../api/a-image-decoder.md), assign the [`AnimatedImageDrawable`](../api/animated-image-drawable.md), and call `start()`:

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
photo.setImageDrawable(d);
if (d instanceof AnimatedImageDrawable) {
  d.repeatCount = 2; // or 'infinite'
  d.addEventListener('animationend', () => {
    console.log('playback finished');
  }, { once: true });
  d.start();
}
```

## Tinting, image alpha, and tiled backgrounds

Tint monochrome icons with [`ImageView.imageTintList`](../api/image-view.md), and adjust opacity with [`ImageView.imageAlpha`](../api/image-view.md) (`0..255` integer):

```js
photo.imageTintList = ColorStateList.valueOf(Color.RED);
photo.imageAlpha = 180;
```

To tile a small bitmap as a view background, use [`BitmapDrawable`](../api/bitmap-drawable.md) with `tileModeX` and `tileModeY`:

```js
const tile = await AImageDecoder.decodeBitmap('images/pattern.png');
const pattern = new BitmapDrawable(activity, tile);
pattern.tileModeX = 'repeat';
pattern.tileModeY = 'repeat';
panel.background = pattern;
```

## Reading pixels and recycling memory

Use [`Bitmap.getPixel()`](../api/bitmap.md) for single pixels (returns a 32-bit ARGB integer) or [`getPixels()`](../api/bitmap.md) / [`setPixels()`](../api/bitmap.md) for bulk RGBA bytes. Ensure the bitmap is not `'hardware'` allocated (for example pass `allocator: 'software'`):

```js
const bmp = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const px = await bmp.getPixels({ x: 0, y: 0, width: 1, height: 1 });
console.log(px[0], px[1], px[2], px[3]); // R, G, B, A

// Release pixel memory immediately when no longer displayed
photo.setImageDrawable(null);
bmp.recycle();
```

## See also

- [`ImageView`](../api/image-view.md)
- [`AImageDecoder`](../api/a-image-decoder.md)
- [`Bitmap`](../api/bitmap.md)
- [`BitmapFactory`](../api/bitmap-factory.md)
- [`BitmapDrawable`](../api/bitmap-drawable.md)
- [`AnimatedImageDrawable`](../api/animated-image-drawable.md)
- [`Color`](../api/color.md), [`ColorStateList`](../api/color-state-list.md)
- [Fetching data over the network](fetch.md), [Reading and writing files](files.md)
