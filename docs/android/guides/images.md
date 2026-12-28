# 显示图片

这一篇讲怎么用 [`AImageDecoder`](../api/a-image-decoder.md) 解码图片文件，用 [`ImageView`](../api/image-view.md) 显示出来：项目 `assets/` 里的图、从网络下载的图、保存在本地文件里的图、动图，以及按视图尺寸解码、像素读写与内存释放。

## 推荐的做法

- **显示一张图分两步：先解码，再写进 `ImageView`。** `ImageView` 不读文件。[`AImageDecoder.decodeBitmap()`](../api/a-image-decoder.md) 在后台解码，返回 `Promise`；兑现之后调 `img.setImageBitmap(bitmap)` 或包成 [`BitmapDrawable`](../api/bitmap-drawable.md) 传给 `img.setImageDrawable(...)`。
- **图片放在项目的 `assets/` 目录里**，解码时写相对于 `assets/` 的路径。
- **确定 `ImageView` 尺寸和 [`scaleType`](../api/image-view.md)**：照片、封面常用 `'centerCrop'`，图标常用默认的 `'fitCenter'`。
- **大图按目标像素解码。** 用 `targetSize` 或 `targetSampleSize` 解码成接近视图在屏幕上的像素数，节省内存。
- **动图用 [`AImageDecoder.decodeDrawable()`](../api/a-image-decoder.md) 解码，再调 `start()`。** 解出来时动图默认未开始播放。

## 第一个例子

从空白 App 开始，在页面顶上显示 `assets/images/cover.jpg`，下面是一行说明文字。

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const page = new LinearLayout(activity);
  page.orientation = 'vertical';

  const px = (dp) => Math.round(dp * activity.density);

  // 1. 先建好视图、定好像素大小：撑满宽度，高 200 dp
  const cover = new ImageView(activity);
  cover.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, px(200));
  // 2. 按比例放大铺满视图，多出的部分裁掉
  cover.scaleType = 'centerCrop';

  const caption = new TextView(activity);
  caption.text = '本周推荐';
  caption.textSize = px(16);
  caption.setPadding(px(16), px(8), 0, 0);

  page.addView(cover);
  page.addView(caption);
  activity.setContentView(page);

  // 3. 解码项目里的图。文件在 <项目>/assets/images/cover.jpg
  const bitmap = await AImageDecoder.decodeBitmap('images/cover.jpg');
  // 4. 显示到 ImageView
  cover.setImageBitmap(bitmap);
});
```

## 读项目 `assets/` 里的图

图片文件放在项目根目录的 `assets/` 下，构建时打包进 App。解码时写相对于 `assets/` 的路径，也可以拼上 `application.fileSystem.assets`：

| 文件在项目里的位置 | 解码时写 |
| --- | --- |
| `assets/logo.png` | `'logo.png'` |
| `assets/images/cover.jpg` | `'images/cover.jpg'` |

某种格式能不能解码，用 [`AImageDecoder.isMimeTypeSupported()`](../api/a-image-decoder.md) 查询。文件不存在或数据损坏时，`Promise` 会以 `DOMException`（`NotFoundError` 或 `EncodingError`）拒绝：

```js
try {
  const bitmap = await AImageDecoder.decodeBitmap('images/cover.jpg');
  photo.setImageBitmap(bitmap);
} catch (err) {
  console.log('图没解出来：' + err.name);
  photo.setImageDrawable(new ColorDrawable(Color.LTGRAY));
}
```

## 图和视图比例不一样时怎么摆

[`ImageView.scaleType`](../api/image-view.md) 决定图怎么放进视图：

| 想要的效果 | `scaleType` |
| --- | --- |
| 铺满视图，多出的部分裁掉（照片、封面、头像） | `'centerCrop'` |
| 整张图都看得到，视图留空（默认） | `'fitCenter'` |
| 整张图都看得到，图比视图小时不放大 | `'centerInside'` |
| 拉伸成视图的大小，图会变形 | `'fitXy'` |

```js
const px = (dp) => Math.round(dp * activity.density);
photo.layoutParams = new LinearLayoutParams(px(64), px(64));
photo.scaleType = 'centerCrop';
```

要在图的四周留出内边距、又不让图画进内边距里，先调用 `setPadding(...)`，再把 [`cropToPadding`](../api/image-view.md) 写成 `true`。

## 让视图的高度跟着图的比例走

宽度撑满、高度按图的比例算时，开启 [`adjustViewBounds`](../api/image-view.md)。注意 Android 原生 `ImageView` 在设置 `adjustViewBounds = true` 时会把 `scaleType` 重置为 `'fitCenter'`，所以如果还要改 `scaleType`，需先设 `adjustViewBounds` 再设 `scaleType`：

```js
photo.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
photo.adjustViewBounds = true;
photo.maxWidth = Math.round(200 * activity.density);
```

## 按显示的大小解码

先用 [`AImageDecoder.decodeHeader()`](../api/a-image-decoder.md) 读取宽高（像素），再按视图的像素尺寸计算 `targetSampleSize`：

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

- `decodeHeader()` 只读取图片头信息，不解码像素。
- `targetSampleSize` 为 `n` 时解码为原图宽高的 `1/n`；`targetSize: { width, height }` 直接指定目标像素尺寸，两者互斥。

## 只解码图的一部分

通过 `crop` 传入 [`Rect`](../api/rect.md) 或 `{ left, top, right, bottom }`（像素坐标）：

```js
const right = await AImageDecoder.decodeBitmap('images/halves.png', {
  crop: new Rect(20, 0, 40, 30),
  allocator: 'software',
});
console.log(right.width, right.height); // 20 30
```

## 显示从网络下载或本地保存的图

`AImageDecoder` 直接接受 [`Blob`](../api/blob.md)、`ArrayBuffer` 和 `ArrayBufferView`（如 `Uint8Array`）：

```js
const res = await fetch('https://example.com/images/banner.jpg');
if (!res.ok) throw new Error('HTTP ' + res.status);
const bitmap = await AImageDecoder.decodeBitmap(await res.blob());
photo.setImageBitmap(bitmap);
```

保存在 [`application.fileSystem`](../api/file-system.md) 中的图片，既可以直接传绝对路径，也可以传 `readBytes()` 读出的字节：

```js
const fs = application.fileSystem;
const bytes = await fs.readBytes(fs.cache + '/avatar.jpg');
const bitmap = await AImageDecoder.decodeBitmap(bytes);
photo.setImageBitmap(bitmap);
```

若需要同步解码内存字节或本地文件，也可使用 [`BitmapFactory`](../api/bitmap-factory.md) 的 `decodeFile()`、`decodeBlob()` 或 `decodeBytes()`。

## 播放动图

GIF、动态 WebP 等动图用 [`AImageDecoder.decodeDrawable()`](../api/a-image-decoder.md) 解码，得到 [`AnimatedImageDrawable`](../api/animated-image-drawable.md) 后放进视图并调用 `start()`：

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
photo.setImageDrawable(d);
if (d instanceof AnimatedImageDrawable) {
  d.repeatCount = 2; // 或 'infinite'
  d.addEventListener('animationend', () => {
    console.log('播放结束');
  }, { once: true });
  d.start();
}
```

## 给图标上色、改透明度与平铺背景

单色图标可通过 [`ImageView.imageTintList`](../api/image-view.md) 上色，或通过 [`ImageView.imageAlpha`](../api/image-view.md)（`0..255` 整数）调整图片透明度：

```js
photo.imageTintList = ColorStateList.valueOf(Color.RED);
photo.imageAlpha = 180;
```

小图案平铺成视图背景时，用 [`BitmapDrawable`](../api/bitmap-drawable.md) 设置 `tileModeX` 和 `tileModeY`：

```js
const tile = await AImageDecoder.decodeBitmap('images/pattern.png');
const pattern = new BitmapDrawable(activity, tile);
pattern.tileModeX = 'repeat';
pattern.tileModeY = 'repeat';
panel.background = pattern;
```

## 读写像素与释放内存

读取单像素使用 [`Bitmap.getPixel()`](../api/bitmap.md)（返回 32 位 ARGB 整数），批量读写 RGBA 字节使用 [`getPixels()`](../api/bitmap.md) 和 [`setPixels()`](../api/bitmap.md)；解码时需确保不是 `'hardware'` 配置（例如传 `allocator: 'software'`）：

```js
const bmp = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const px = await bmp.getPixels({ x: 0, y: 0, width: 1, height: 1 });
console.log(px[0], px[1], px[2], px[3]); // R, G, B, A

// 不再显示时立即释放像素内存
photo.setImageDrawable(null);
bmp.recycle();
```

## 参见

- [`ImageView`](../api/image-view.md)
- [`AImageDecoder`](../api/a-image-decoder.md)
- [`Bitmap`](../api/bitmap.md)
- [`BitmapFactory`](../api/bitmap-factory.md)
- [`BitmapDrawable`](../api/bitmap-drawable.md)
- [`AnimatedImageDrawable`](../api/animated-image-drawable.md)
- [`Color`](../api/color.md)、[`ColorStateList`](../api/color-state-list.md)
- [从网络取数据](fetch.md)、[读写文件](files.md)
