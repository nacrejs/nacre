# 显示图片

这一篇讲怎么用 [`AImageDecoder`](../api/a-image-decoder.md) 解码图片文件，用 [`ImageView`](../api/image-view.md) 显示出来：项目 `assets/` 里的图、从网络下载的图、保存在本地文件里的图、动图，以及图在视图里怎么摆、按显示的大小解码、上色、平铺、释放内存。每个方法和属性的细节在这几个类的参考页，解码出来的图见 [`Bitmap`](../api/bitmap.md)。

## 推荐的做法

- **显示一张图分两步：先解码，再写进 `ImageView`。** `ImageView` 不读文件。[`AImageDecoder.decodeBitmap()`](../api/a-image-decoder/decodebitmap.md) 在后台解码，返回 `Promise`；兑现之后包成 [`BitmapDrawable`](../api/bitmap-drawable.md)，写进 `ImageView` 的 [`drawable`](../api/image-view/drawable.md)。
- **图片放在项目的 `assets/` 目录里**，解码时写相对于 `assets/` 的路径。
- **给 `ImageView` 定好 dp 的宽高，用 [`scaleType`](../api/image-view/scaletype.md) 决定图怎么放进去**：照片、封面用 `'centerCrop'`，图标和要看全的图用默认的 `'fitCenter'`。解码出来的图上一个像素是屏幕上一个像素，宽高是 `'wrapContent'` 时视图的大小随手机的屏幕密度变；网络图片到达之前视图里还没有图，宽高是 `'wrapContent'` 时视图的大小会在图到达时改变。
- **大图按显示的大小解码。** 用 `targetSize` 或 `targetSampleSize` 解码成接近视图在屏幕上的像素数，解出来的图小，占的内存就少。
- **动图用 [`AImageDecoder.decodeDrawable()`](../api/a-image-decoder/decodedrawable.md) 解码，再调 `start()`。** 解出来时动图没有在播。

## 第一个例子

从空白 App 开始，在页面顶上显示 `assets/images/cover.jpg`，下面是一行说明文字。

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';

  // 1. 先建好视图、定好大小：撑满宽度，高 200 dp
  const cover = new ImageView();
  cover.layout = { width: 'matchParent', height: 200 };
  // 2. 图按比例放大到铺满视图，多出的部分裁掉
  cover.scaleType = 'centerCrop';

  const caption = new TextView();
  caption.text = '本周推荐';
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

  // 3. 解码项目里的图。文件在 <项目>/assets/images/cover.jpg
  const bitmap = await AImageDecoder.decodeBitmap('images/cover.jpg');
  // 4. 包成 BitmapDrawable，写进 ImageView
  cover.drawable = new BitmapDrawable(bitmap);
});
```

**效果**

- 页面一出来，状态栏下面是一块撑满宽度、200 dp 高的空白，下面是「本周推荐」。
- 解码完成后图出现在空白处，保持宽高比铺满这块地方，多出的部分裁掉。

单独试下面某一节时，先写这一行，再把那一节的代码接在后面：

```js
const photo = new ImageView();
```

## 读项目 `assets/` 里的图

图片文件放在项目根目录的 `assets/` 下，构建时打包进 App。解码时写相对于 `assets/` 的路径，不带开头的 `/`：

| 文件在项目里的位置 | 解码时写 |
| --- | --- |
| `assets/logo.png` | `'logo.png'` |
| `assets/images/cover.jpg` | `'images/cover.jpg'` |

能解码的格式有 PNG、JPEG、WebP、GIF、HEIF 等。某种格式能不能解码，用 [`AImageDecoder.isMimeTypeSupported()`](../api/a-image-decoder/ismimetypesupported.md) 问。

文件不存在、内容不是图片时，`Promise` 以一个 `Error` 被拒绝，`name` 是系统给的异常名：

```js
try {
  const bitmap = await AImageDecoder.decodeBitmap('images/cover.jpg');
  photo.drawable = new BitmapDrawable(bitmap);
} catch (err) {
  console.log('图没解出来：' + err.name);
  photo.drawable = new ColorDrawable('#eeeeee');
}
```

**效果**：`assets/images/cover.jpg` 不存在时，控制台输出 `图没解出来：FileNotFoundException`，`photo` 显示一块浅灰色。内容不是图片时输出的是 `DecodeException`。

## 图和视图比例不一样时怎么摆

[`scaleType`](../api/image-view/scaletype.md) 决定图怎么放进视图：

| 想要的效果 | 写 |
| --- | --- |
| 铺满视图，多出的部分裁掉（照片、封面、头像） | `'centerCrop'` |
| 整张图都看得到，视图留空（默认） | `'fitCenter'` |
| 整张图都看得到，图比视图小时不放大 | `'centerInside'` |
| 拉伸成视图的大小，图会变形 | `'fitXY'` |

```js
photo.layout = { width: 64, height: 64 };
photo.scaleType = 'centerCrop';
```

**效果**：不管原图是横的还是竖的，`photo` 都铺满 64 × 64 dp，多出的部分裁掉。

要在图的四周留一圈边、又不让 `'centerCrop'` 的图画进这一圈，设内边距，再把 [`cropToPadding`](../api/image-view/croptopadding.md) 写成 `true`。

## 让视图的高度跟着图的比例走

宽度撑满、高度按图的比例算：

```js
photo.layout = { width: 'matchParent', height: 'wrapContent' };
photo.adjustViewBounds = true;
```

**效果**：`photo` 撑满父视图的宽度，高度按图的宽高比算出来，整张图都看得到、上下不留空。

[`adjustViewBounds`](../api/image-view/adjustviewbounds.md) 是 `true` 时，[`maxWidth`](../api/image-view/maxwidth.md)、[`maxHeight`](../api/image-view/maxheight.md) 限制视图最大能有多大，另一个方向按比例跟着变小：

```js
photo.layout = { width: 'wrapContent', height: 'wrapContent' };
photo.adjustViewBounds = true;
photo.maxWidth = 50;
```

**效果**：图本来比 50 dp 宽时，`photo` 宽 50 dp，高按图的比例缩小。在 Pixel 6（Android 17）上，一张 400 × 300 像素、`density` 是 160 的图排出来是 49.90 × 37.33 dp。

## 图上一个像素在屏幕上多大

`ImageView` 的宽高是 `'wrapContent'` 时，视图的大小就是图本来的大小。图本来多大由 [`Bitmap`](../api/bitmap.md) 的 [`density`](../api/bitmap/density.md) 决定：

| `density` | 图上一个像素 | 40 像素宽的图在 Pixel 6 上 |
| --- | --- | --- |
| `null`（`decodeBitmap()` 解出来的图是这样） | 屏幕上一个像素 | 15.24 dp |
| `160` | 1 dp | 40 dp |
| `480` | 1/3 dp | 13.33 dp |

`480` 那一行是按比例算出来的。

设计稿按 3 倍图出的图标，解码后把 `density` 写成 480，在每台手机上都显示成设计稿上的 dp 大小：

```js
const bitmap = await AImageDecoder.decodeBitmap('images/icon@3x.png');
bitmap.density = 480;
photo.layout = { width: 'wrapContent', height: 'wrapContent' };
photo.drawable = new BitmapDrawable(bitmap);
```

**效果**：`icon@3x.png` 是 96 像素宽时，`photo` 宽 32 dp。

宽高写成固定的 dp、`scaleType` 是 `'centerCrop'`、`'fitCenter'` 这类缩放的取值时，图缩放到视图的大小，`density` 不影响它在屏幕上多大。

## 按显示的大小解码

一张 4000 × 3000 的照片完整解码，`'argb8888'` 格式下占 4000 × 3000 × 4 = 48,000,000 字节。显示它的视图只有 120 × 120 dp 时，在 1 dp 是 2.625 个像素的屏幕上只需要 315 × 315 个像素。先读图的大小，再按视图的像素数解码：

```js
/**
 * 按视图在屏幕上的像素数解码一张图，解出来的图不比视图小
 * @param {string} path
 * @param {number} widthDp
 * @param {number} heightDp
 * @param {number} density 1 dp 是几个像素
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

**效果**：`photo` 放进页面后，在 1 dp 是 2.625 个像素的屏幕上，4000 × 3000 的照片按 1/9 解码，解出来的图约 444 × 333 像素，占的内存是完整解码的 1/81 左右。

- [`decodeHeader()`](../api/a-image-decoder/decodeheader.md) 只读图的开头，不解码像素。
- `targetSampleSize` 是 n 时解出原图宽高的 1/n，宽高比不变。
- `targetSize: { width, height }` 直接指定宽高，宽高比和原图不一样时图会变形。和 `targetSampleSize` 只能写一个。
- 视图还没放进页面时 `photo.activity` 是 `null`，上面的代码用 1 代替密度。在 `activitycreate` 里可以直接读 `e.activity.configuration.density`。

## 只解码图的一部分

```js
const right = await AImageDecoder.decodeBitmap('images/halves.png', {
  crop: { x: 20, y: 0, width: 20, height: 30 },
});
console.log(right.width, right.height);
```

**结果**：`assets/images/halves.png` 是 40 × 30 的图时，控制台输出 `20 30`：只解了右半边。

同时写了 `targetSize` 或 `targetSampleSize` 时，`crop` 按缩放之后的大小算。超出图的范围时 `Promise` 以 `IllegalStateException` 被拒绝。已经解码出来的图要裁一块，用 [`Bitmap.createBitmap()`](../api/bitmap/createbitmap.md)。

## 显示从网络下载的图

用 [`fetch()`](../api/fetch.md) 下载，用 [`res.blob()`](../api/response/blob.md) 读成 `Blob`，直接交给 `decodeBitmap()`：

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
  console.log('图片没取到：' + err.name + ' ' + err.message);
}
```

**效果**

- `photo` 放进页面后，先显示一块浅灰色占位。
- 下载、解码完成后换成图片，铺满 200 dp 高的视图。
- 网络出错、服务器返回的不是 2xx、内容不是图片时，控制台输出原因，占位留着。

- `blob()` 读成的 `Blob`，内容不进入 JS 的内存，直接交给 `decodeBitmap()`。`arrayBuffer()` 读成的 `ArrayBuffer` 也能直接交给它。
- 视图的大小先定好，图到达时视图不会变大变小。
- 大图同样按显示的大小解码：`decodeHeader()` 也收 `Blob`，见上一节的 `decodeForView()`，把路径换成 `Blob` 即可。

## 显示保存在本地文件里的图

App 自己保存的图（比如下载过的图存进 [`application.fileSystem`](../api/file-system.md) 的目录）用 `readBytes()` 读成 `ArrayBuffer`，再解码：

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

**效果**：第一次运行时下载头像存进缓存目录，再显示；之后直接从缓存目录读。缓存目录在存储空间不够时会被系统清掉，清掉之后下次运行重新下载。

## 播放动图

GIF、动图 WebP 这类动图用 [`decodeDrawable()`](../api/a-image-decoder/decodedrawable.md) 解码，得到 [`AnimatedImageDrawable`](../api/animated-image-drawable.md)，写进视图，再调 [`start()`](../api/animated-image-drawable/start.md)：

```js
photo.layout = { width: 64, height: 64 };
const d = await AImageDecoder.decodeDrawable('images/loading.gif');
photo.drawable = d;
if (d instanceof AnimatedImageDrawable) d.start();
```

**效果**：`photo` 放进页面后，64 × 64 dp 的视图里播放 `loading.gif`，按文件里写的次数循环。

- `decodeDrawable()` 对动图返回 `AnimatedImageDrawable`，对别的图返回 `BitmapDrawable`，两种都能直接写进 `drawable`。只有动图需要 `start()`，用 `instanceof` 判断。
- 只要一张静态的图时用 `decodeBitmap()`，它对动图只解第一帧。

## 让动图只播几遍、停下

[`repeatCount`](../api/animated-image-drawable/repeatcount.md) 是播完第一遍之后再重复几遍，`'infinite'` 是一直循环。动图停下时派发 [`animationend`](../api/animated-image-drawable/animationend-event.md)：

```js
const d = await AImageDecoder.decodeDrawable('images/success.gif');
if (d instanceof AnimatedImageDrawable) {
  photo.drawable = d;
  d.repeatCount = 0;
  d.addEventListener('animationend', () => {
    console.log('播完了');
  }, { once: true });
  d.start();
}
```

**效果**：`photo` 放进页面后，动图播一遍就停下，控制台输出 `播完了`。

一直循环的动图用 [`stop()`](../api/animated-image-drawable/stop.md) 停下，停下时同样派发 `animationend`：

```js
const spinner = await AImageDecoder.decodeDrawable('images/loading.gif');
if (spinner instanceof AnimatedImageDrawable) {
  photo.drawable = spinner;
  spinner.repeatCount = 'infinite';
  spinner.start();
  // 数据到了之后停下
  const res = await fetch('https://example.com/api/feed');
  spinner.stop();
  console.log(res.status, spinner.isRunning);
}
```

**效果**：请求期间动图一直转；请求完成后停下，控制台输出状态码和 `false`。

## 一个动图用在好几个地方

同一个 `AnimatedImageDrawable` 可以同时写进好几个 `ImageView`，也可以当别的视图的 [`background`](../api/view/background.md)。这些视图显示同一帧、一起播放：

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

**效果**：两个视图放进页面后，一个 24 dp、一个 96 dp，同时播放同一帧。`animationstart`、`animationend` 只派发一次，不是每个视图一次。

`start()`、`stop()`、`repeatCount` 只有一份，对所有视图一起生效。每个 `ImageView` 的 [`imageAlpha`](../api/image-view/imagealpha.md)、[`colorFilter`](../api/image-view/colorfilter.md) 各管各的。要各播各的，对同一个文件调两次 `decodeDrawable()`，得到两个动图。

## 给图标上色、改透明度

单色的图标用 [`colorFilter`](../api/image-view/colorfilter.md) 画成想要的颜色，一个图标文件就能用在不同颜色的地方：

```js
const icon = await AImageDecoder.decodeBitmap('images/heart.png');
photo.drawable = new BitmapDrawable(icon);
photo.colorFilter = { color: '#e53935' };
```

**效果**：图标不透明的部分画成红色，透明的部分还是透明。

`colorFilter` 写 `null` 去掉上色。`mode` 可以换成别的混合方式，比如 `'multiply'` 让颜色和图相乘，见 [`colorFilter`](../api/image-view/colorfilter.md)。

只让图变淡、背景不变，用 [`imageAlpha`](../api/image-view/imagealpha.md)：

```js
photo.imageAlpha = 0.4;
```

**效果**：图只有 40% 的不透明度，视图的背景不受影响。

## 用图片做背景、平铺

[`BitmapDrawable`](../api/bitmap-drawable.md) 是一个 `Drawable`，也能写进任何视图的 [`background`](../api/view/background.md)。小图案平铺成背景时，把 [`tileModeX`](../api/bitmap-drawable/tilemodex.md)、[`tileModeY`](../api/bitmap-drawable/tilemodey.md) 写成 `'repeat'`：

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

**效果**：`panel` 放进页面后，`pattern.png` 按每个像素 1 dp 的大小铺满 300 dp 高的背景。

不写平铺时，背景上的图拉伸成视图的大小。圆角、边框、渐变这类背景见[设置背景、圆角、边框和阴影](appearance.md)。

## 读一个像素的颜色

[`getPixel()`](../api/bitmap/getpixel.md) 读图上一个像素的颜色，返回颜色字符串。要读像素的图，解码时写 `allocator: 'software'`：不写时图可能放在显存里，读像素抛 `InvalidStateError`。

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
console.log(bitmap.getPixel(5, 5), bitmap.getPixel(35, 25));
```

**结果**：`assets/images/halves.png` 是左半边红、右半边蓝的 40 × 30 的图时，控制台输出 `#ff0000 #0000ff`。坐标的单位是像素，从 0 开始。

## 不再用的大图马上释放内存

没有任何引用的 `Bitmap` 会被自动回收，一般不用管。要马上收回一张大图的内存时，调 [`recycle()`](../api/bitmap/recycle.md)：

```js
const big = await AImageDecoder.decodeBitmap('images/photo.jpg');
photo.drawable = new BitmapDrawable(big);

// 离开这一屏时
photo.drawable = null;
big.recycle();
console.log(big.isRecycled);
```

**效果**：控制台输出 `true`，图的像素内存马上释放。

- 还有在页面上的视图显示着这张图时，`recycle()` 抛 `InvalidStateError`，图不释放。先把图从视图上拿下来（`drawable` 写 `null`，或者把视图从页面上移走），再释放。
- 释放之后再用这张图（读像素、缩放、建 `BitmapDrawable`）抛 `InvalidStateError`。`width`、`height` 还能读。

## 参见

- [`ImageView`](../api/image-view.md)：显示图片的视图
- [`AImageDecoder`](../api/a-image-decoder.md)：解码图片文件
- [`Bitmap`](../api/bitmap.md)：解码出来的图
- [`BitmapDrawable`](../api/bitmap-drawable.md)：把图画在视图上
- [`AnimatedImageDrawable`](../api/animated-image-drawable.md)：动图
- [单位](../api/units.md#图片的像素)：图片的尺寸为什么是像素
- [从网络取数据](fetch.md)：`fetch()`
- [读写文件](files.md)：`application.fileSystem`
