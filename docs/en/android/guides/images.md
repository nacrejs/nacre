# Showing images

This guide covers how to decode image files with [`AImageDecoder`](../api/a-image-decoder.md) and show them with [`ImageView`](../api/image-view.md): images in the project's `assets/`, images downloaded from the network, images saved in local files, and animated images, as well as how an image is placed in a view, decoding to the displayed size, tinting, tiling, and releasing memory. The details of each method and property are on the reference pages of these classes, and for decoded images see [`Bitmap`](../api/bitmap.md).

## Recommended practices

- **Showing an image takes two steps: decode first, then write it to an `ImageView`.** `ImageView` doesn't read files. [`AImageDecoder.decodeBitmap()`](../api/a-image-decoder/decodebitmap.md) decodes in the background and returns a `Promise`; once it fulfills, wrap the result in a [`BitmapDrawable`](../api/bitmap-drawable.md) and write it to the `ImageView`'s [`drawable`](../api/image-view/drawable.md).
- **Put images in the project's `assets/` directory**, and when decoding write the path relative to `assets/`.
- **Give the `ImageView` a width and height in dp, and use [`scaleType`](../api/image-view/scaletype.md) to decide how the image fits in**: use `'centerCrop'` for photos and covers, and the default `'fitCenter'` for icons and images that must be seen whole. A decoded image's pixel is one screen pixel, so when the width and height are `'wrapContent'` the view's size varies with the phone's screen density; before a network image arrives the view has no image yet, and when the width and height are `'wrapContent'` the view's size changes when the image arrives.
- **Decode large images to the displayed size.** Use `targetSize` or `targetSampleSize` to decode to a pixel count close to what the view takes on the screen; the smaller the decoded image, the less memory it takes.
- **Decode animated images with [`AImageDecoder.decodeDrawable()`](../api/a-image-decoder/decodedrawable.md), then call `start()`.** Right after decoding the animated image isn't playing.

## The first example

Starting from an empty app, show `assets/images/cover.jpg` at the top of the activity, with a line of caption text below it.

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';

  // 1. Create the view and set its size first: fill the width, 200 dp high
  const cover = new ImageView();
  cover.layout = { width: 'matchParent', height: 200 };
  // 2. The image is enlarged proportionally to fill the view, and the excess is cropped
  cover.scaleType = 'centerCrop';

  const caption = new TextView();
  caption.text = 'Recommended this week';
  caption.textSize = 16;
  caption.paddingStart = 16;
  caption.paddingTop = 8;

  page.addView(cover);
  page.addView(caption);
  activity.contentView = page;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    page.paddingTop = insets.systemBars.top;
  });

  // 3. Decode the image in the project. The file is <project>/assets/images/cover.jpg
  const bitmap = await AImageDecoder.decodeBitmap('images/cover.jpg');
  // 4. Wrap it in a BitmapDrawable and write it to the ImageView
  cover.drawable = new BitmapDrawable(bitmap);
});
```

**Effect**

- As soon as the activity appears, below the status bar there is a blank area filling the width and 200 dp high, and below it "Recommended this week".
- When decoding finishes, the image appears in the blank area, filling it with its aspect ratio kept, and the excess is cropped.

To try one of the sections below on its own, write this line first, then follow it with that section's code:

```js
const photo = new ImageView();
```

## Reading an image in the project's `assets/`

Image files go under `assets/` in the project root and are packaged into the app at build time. When decoding, write the path relative to `assets/`, without a leading `/`:

| The file's location in the project | Write when decoding |
| --- | --- |
| `assets/logo.png` | `'logo.png'` |
| `assets/images/cover.jpg` | `'images/cover.jpg'` |

The formats that can be decoded include PNG, JPEG, WebP, GIF and HEIF. To ask whether a format can be decoded, use [`AImageDecoder.isMimeTypeSupported()`](../api/a-image-decoder/ismimetypesupported.md).

When the file doesn't exist or the content isn't an image, the `Promise` is rejected with an `Error` whose `name` is the exception name the system gave:

```js
try {
  const bitmap = await AImageDecoder.decodeBitmap('images/cover.jpg');
  photo.drawable = new BitmapDrawable(bitmap);
} catch (err) {
  console.log('Image failed to decode: ' + err.name);
  photo.drawable = new ColorDrawable('#eeeeee');
}
```

**Effect**: When `assets/images/cover.jpg` doesn't exist, the console prints `Image failed to decode: FileNotFoundException` and `photo` shows a light gray block. When the content isn't an image it prints `DecodeException`.

## How the image is placed when its ratio differs from the view's

[`scaleType`](../api/image-view/scaletype.md) decides how the image fits in the view:

| The effect you want | Write |
| --- | --- |
| Fill the view and crop the excess (photos, covers, avatars) | `'centerCrop'` |
| The whole image is visible, with the view left empty (the default) | `'fitCenter'` |
| The whole image is visible, and it isn't enlarged when it is smaller than the view | `'centerInside'` |
| Stretch to the view's size, and the image is distorted | `'fitXY'` |

```js
photo.layout = { width: 64, height: 64 };
photo.scaleType = 'centerCrop';
```

**Effect**: Whether the original is landscape or portrait, `photo` is filled at 64 × 64 dp and the excess is cropped.

To leave a ring of margin around the image and keep a `'centerCrop'` image from being drawn into it, set the padding, then write [`cropToPadding`](../api/image-view/croptopadding.md) as `true`.

## Making the view's height follow the image's ratio

The width fills, and the height is worked out from the image's ratio:

```js
photo.layout = { width: 'matchParent', height: 'wrapContent' };
photo.adjustViewBounds = true;
```

**Effect**: `photo` fills the parent's width, and its height is worked out from the image's aspect ratio, so the whole image is visible with no empty space above or below.

When [`adjustViewBounds`](../api/image-view/adjustviewbounds.md) is `true`, [`maxWidth`](../api/image-view/maxwidth.md) and [`maxHeight`](../api/image-view/maxheight.md) limit how large the view can be at most, and the other direction shrinks proportionally:

```js
photo.layout = { width: 'wrapContent', height: 'wrapContent' };
photo.adjustViewBounds = true;
photo.maxWidth = 50;
```

**Effect**: When the image is naturally wider than 50 dp, `photo` is 50 dp wide and its height shrinks following the image's ratio. On a Pixel 6 (Android 17), an image 400 × 300 pixels with a `density` of 160 is laid out at 49.90 × 37.33 dp.

## How large one pixel of the image is on the screen

When an `ImageView`'s width and height are `'wrapContent'`, the view's size is the image's own size. How large the image naturally is is decided by the [`density`](../api/bitmap/density.md) of the [`Bitmap`](../api/bitmap.md):

| `density` | One pixel of the image | An image 40 pixels wide on a Pixel 6 |
| --- | --- | --- |
| `null` (this is the case for an image from `decodeBitmap()`) | One screen pixel | 15.24 dp |
| `160` | 1 dp | 40 dp |
| `480` | 1/3 dp | 13.33 dp |

The `480` row is worked out proportionally.

For an icon the design made at 3x, write `density` as 480 after decoding, and it shows at the dp size on the design on every phone:

```js
const bitmap = await AImageDecoder.decodeBitmap('images/icon@3x.png');
bitmap.density = 480;
photo.layout = { width: 'wrapContent', height: 'wrapContent' };
photo.drawable = new BitmapDrawable(bitmap);
```

**Effect**: When `icon@3x.png` is 96 pixels wide, `photo` is 32 dp wide.

When the width and height are fixed dp values and `scaleType` is a value that scales, such as `'centerCrop'` or `'fitCenter'`, the image is scaled to the view's size, and `density` doesn't affect how large it is on the screen.

## Decoding to the displayed size

Fully decoding a 4000 × 3000 photo takes 4000 × 3000 × 4 = 48,000,000 bytes in the `'argb8888'` format. When the view that shows it is only 120 × 120 dp, on a screen where 1 dp is 2.625 pixels it needs only 315 × 315 pixels. Read the image's size first, then decode according to the view's pixel count:

```js
/**
 * Decodes an image according to the view's pixel count on the screen, and the decoded image is not smaller than the view
 * @param {string} path
 * @param {number} widthDp
 * @param {number} heightDp
 * @param {number} density How many pixels 1 dp is
 */
async function decodeForView(path, widthDp, heightDp, density) {
  const info = await AImageDecoder.decodeHeader(path);
  const widthPx = Math.ceil(widthDp * density);
  const heightPx = Math.ceil(heightDp * density);
  const sample = Math.max(1, Math.floor(Math.min(info.size.width / widthPx, info.size.height / heightPx)));
  return AImageDecoder.decodeBitmap(path, { targetSampleSize: sample });
}

photo.layout = { width: 120, height: 120 };
photo.scaleType = 'centerCrop';
const density = photo.activity?.configuration.density ?? 1;
const bitmap = await decodeForView('images/photo.jpg', 120, 120, density);
photo.drawable = new BitmapDrawable(bitmap);
```

**Effect**: After `photo` is put in an activity, on a screen where 1 dp is 2.625 pixels, the 4000 × 3000 photo is decoded at 1/9, the decoded image is about 444 × 333 pixels, and the memory it takes is about 1/81 of a full decode.

- [`decodeHeader()`](../api/a-image-decoder/decodeheader.md) reads only the start of the image and doesn't decode pixels.
- When `targetSampleSize` is n, it decodes to 1/n of the original width and height, with the aspect ratio unchanged.
- `targetSize: { width, height }` specifies the width and height directly, and the image is distorted when the aspect ratio differs from the original. Only one of it and `targetSampleSize` can be written.
- Before the view is put in an activity, `photo.activity` is `null`, and the code above uses 1 in place of the density. In `activitycreate` you can read `e.activity.configuration.density` directly.

## Decoding only part of the image

```js
const right = await AImageDecoder.decodeBitmap('images/halves.png', {
  crop: { x: 20, y: 0, width: 20, height: 30 },
});
console.log(right.width, right.height);
```

**Result**: When `assets/images/halves.png` is a 40 × 30 image, the console prints `20 30`: only the right half was decoded.

When `targetSize` or `targetSampleSize` is also written, `crop` is counted at the scaled size. When it goes beyond the image, the `Promise` is rejected with `IllegalStateException`. To cut a block out of an image that is already decoded, use [`Bitmap.createBitmap()`](../api/bitmap/createbitmap.md).

## Showing an image downloaded from the network

Download with [`fetch()`](../api/fetch.md), read it into a `Blob` with [`res.blob()`](../api/response/blob.md), and hand it directly to `decodeBitmap()`:

```js
photo.layout = { width: 'matchParent', height: 200 };
photo.scaleType = 'centerCrop';
photo.drawable = new ColorDrawable('#eeeeee');

try {
  const res = await fetch('https://example.com/images/banner.jpg');
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const bitmap = await AImageDecoder.decodeBitmap(await res.blob());
  photo.drawable = new BitmapDrawable(bitmap);
} catch (err) {
  console.log('Image not fetched: ' + err.name + ' ' + err.message);
}
```

**Effect**

- After `photo` is put in an activity, a light gray placeholder shows first.
- When the download and decoding finish, it is replaced by the image, filling the view 200 dp high.
- When the network fails, the server returns something other than 2xx, or the content isn't an image, the console prints the reason and the placeholder stays.

- The content of a `Blob` read with `blob()` doesn't enter JS's memory, and it is handed directly to `decodeBitmap()`. An `ArrayBuffer` read with `arrayBuffer()` can also be handed to it directly.
- Set the view's size first, so the view doesn't grow or shrink when the image arrives.
- Large images should likewise be decoded to the displayed size: `decodeHeader()` also takes a `Blob`, see `decodeForView()` in the previous section, and replace the path with a `Blob`.

## Showing an image saved in a local file

For an image the app saved itself (for example a downloaded image stored in a directory of [`application.fileSystem`](../api/file-system.md)), read it into an `ArrayBuffer` with `readBytes()`, then decode:

```js
const fs = application.fileSystem;
const path = fs.cache + '/avatar.jpg';

if (!(await fs.exists(path))) {
  const res = await fetch('https://example.com/users/42/avatar.jpg');
  if (!res.ok) throw new Error('HTTP ' + res.status);
  await fs.writeBytes(path, await res.blob());
}
const bitmap = await AImageDecoder.decodeBitmap(await fs.readBytes(path));
photo.drawable = new BitmapDrawable(bitmap);
```

**Effect**: The first time it runs, the avatar is downloaded and stored in the cache directory, then shown; after that it is read straight from the cache directory. The cache directory is cleared by the system when storage runs low, and after it is cleared the next run downloads again.

## Playing an animated image

Animated images such as GIF and animated WebP are decoded with [`decodeDrawable()`](../api/a-image-decoder/decodedrawable.md), which gives an [`AnimatedImageDrawable`](../api/animated-image-drawable.md); write it to a view, then call [`start()`](../api/animated-image-drawable/start.md):

```js
photo.layout = { width: 64, height: 64 };
const d = await AImageDecoder.decodeDrawable('images/loading.gif');
photo.drawable = d;
if (d instanceof AnimatedImageDrawable) d.start();
```

**Effect**: After `photo` is put in an activity, `loading.gif` plays in the 64 × 64 dp view, looping the number of times written in the file.

- `decodeDrawable()` returns an `AnimatedImageDrawable` for an animated image and a `BitmapDrawable` for any other image, and both can be written straight to `drawable`. Only an animated image needs `start()`, so check with `instanceof`.
- When you only want a static image, use `decodeBitmap()`, which decodes only the first frame of an animated image.

## Making an animated image play only a few times, or stop

[`repeatCount`](../api/animated-image-drawable/repeatcount.md) is how many more times to repeat after the first pass, and `'infinite'` loops forever. When the animated image stops, [`animationend`](../api/animated-image-drawable/animationend-event.md) is dispatched:

```js
const d = await AImageDecoder.decodeDrawable('images/success.gif');
if (d instanceof AnimatedImageDrawable) {
  photo.drawable = d;
  d.repeatCount = 0;
  d.addEventListener('animationend', () => {
    console.log('Finished playing');
  }, { once: true });
  d.start();
}
```

**Effect**: After `photo` is put in an activity, the animated image plays once and stops, and the console prints `Finished playing`.

An animated image that loops forever is stopped with [`stop()`](../api/animated-image-drawable/stop.md), which also dispatches `animationend` when it stops:

```js
const spinner = await AImageDecoder.decodeDrawable('images/loading.gif');
if (spinner instanceof AnimatedImageDrawable) {
  photo.drawable = spinner;
  spinner.repeatCount = 'infinite';
  spinner.start();
  // Stop once the data has arrived
  const res = await fetch('https://example.com/api/feed');
  spinner.stop();
  console.log(res.status, spinner.isRunning);
}
```

**Effect**: The animated image keeps spinning during the request; when the request finishes it stops, and the console prints the status code and `false`.

## Using one animated image in several places

The same `AnimatedImageDrawable` can be written to several `ImageView`s at once, and can also serve as another view's [`background`](../api/view/background.md). These views show the same frame and play together:

```js
const d = await AImageDecoder.decodeDrawable('images/loading.gif');
const small = new ImageView();
small.layout = { width: 24, height: 24 };
const large = new ImageView();
large.layout = { width: 96, height: 96 };
small.drawable = d;
large.drawable = d;
if (d instanceof AnimatedImageDrawable) d.start();
```

**Effect**: After the two views are put in an activity, one at 24 dp and one at 96 dp, they play the same frame at the same time. `animationstart` and `animationend` are dispatched only once, not once per view.

`start()`, `stop()` and `repeatCount` exist only once and take effect on all the views together. Each `ImageView`'s [`imageAlpha`](../api/image-view/imagealpha.md) and [`colorFilter`](../api/image-view/colorfilter.md) are independent. To make them play separately, call `decodeDrawable()` twice on the same file to get two animated images.

## Tinting an icon and changing its opacity

A single-color icon is drawn in the color you want with [`colorFilter`](../api/image-view/colorfilter.md), so one icon file can be used where different colors are needed:

```js
const icon = await AImageDecoder.decodeBitmap('images/heart.png');
photo.drawable = new BitmapDrawable(icon);
photo.colorFilter = { color: '#e53935' };
```

**Effect**: The opaque parts of the icon are drawn in red, and the transparent parts stay transparent.

Write `null` to `colorFilter` to remove the tint. `mode` can be changed to another blend mode, for example `'multiply'` to multiply the color with the image, see [`colorFilter`](../api/image-view/colorfilter.md).

To make only the image fainter and leave the background unchanged, use [`imageAlpha`](../api/image-view/imagealpha.md):

```js
photo.imageAlpha = 0.4;
```

**Effect**: The image is only 40% opaque, and the view's background isn't affected.

## Using an image as a background, and tiling

[`BitmapDrawable`](../api/bitmap-drawable.md) is a `Drawable`, and can also be written to any view's [`background`](../api/view/background.md). To tile a small pattern as a background, write [`tileModeX`](../api/bitmap-drawable/tilemodex.md) and [`tileModeY`](../api/bitmap-drawable/tilemodey.md) as `'repeat'`:

```js
const tile = await AImageDecoder.decodeBitmap('images/pattern.png');
tile.density = 160;
const pattern = new BitmapDrawable(tile);
pattern.tileModeX = 'repeat';
pattern.tileModeY = 'repeat';

const panel = new LinearLayout();
panel.layout = { width: 'matchParent', height: 300 };
panel.background = pattern;
```

**Effect**: After `panel` is put in an activity, `pattern.png` covers the background 300 dp high at 1 dp per pixel.

Without tiling, the image on a background is stretched to the view's size. For backgrounds such as rounded corners, borders and gradients, see [Setting backgrounds, rounded corners, borders and shadows](appearance.md).

## Reading the color of one pixel

[`getPixel()`](../api/bitmap/getpixel.md) reads the color of one pixel of the image and returns a color string. For an image whose pixels you want to read, write `allocator: 'software'` when decoding: without it the image may be in graphics memory, and reading a pixel throws `InvalidStateError`.

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
console.log(bitmap.getPixel(5, 5), bitmap.getPixel(35, 25));
```

**Result**: When `assets/images/halves.png` is a 40 × 30 image, red on the left half and blue on the right half, the console prints `#ff0000 #0000ff`. Coordinates are in pixels, starting from 0.

## Releasing a large image's memory right away when it is no longer used

A `Bitmap` with no references is reclaimed automatically, and you usually needn't worry about it. When you want to take back a large image's memory right away, call [`recycle()`](../api/bitmap/recycle.md):

```js
const big = await AImageDecoder.decodeBitmap('images/photo.jpg');
photo.drawable = new BitmapDrawable(big);

// When leaving this screen
photo.drawable = null;
big.recycle();
console.log(big.isRecycled);
```

**Effect**: The console prints `true`, and the image's pixel memory is released right away.

- While a view on an activity is still showing the image, `recycle()` throws `InvalidStateError` and the image isn't released. Take the image off the view first (write `null` to `drawable`, or remove the view from the activity), then release it.
- Using the image after release (reading pixels, scaling, creating a `BitmapDrawable`) throws `InvalidStateError`. `width` and `height` can still be read.

## See also

- [`ImageView`](../api/image-view.md): the view that shows images
- [`AImageDecoder`](../api/a-image-decoder.md): decodes image files
- [`Bitmap`](../api/bitmap.md): the decoded image
- [`BitmapDrawable`](../api/bitmap-drawable.md): draws an image on a view
- [`AnimatedImageDrawable`](../api/animated-image-drawable.md): animated images
- [Units](../api/units.md#pixels-in-images): why an image's size is in pixels
- [Fetching data from the network](fetch.md): `fetch()`
- [Reading and writing files](files.md): `application.fileSystem`
