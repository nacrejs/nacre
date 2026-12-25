---
type: reference
native: "android.graphics.ImageDecoder#decodeDrawable"
---

# `AImageDecoder.decodeDrawable()` 静态方法

**`AImageDecoder.decodeDrawable()`** 静态方法把一张图解码成能直接写进 [`ImageView`](../image-view.md) 的 [`Drawable`](../drawable.md)：动图得到能播放的 [`AnimatedImageDrawable`](../animated-image-drawable.md)，别的图得到拿着解出来那张 [`Bitmap`](../bitmap.md) 的 [`BitmapDrawable`](../bitmap-drawable.md)。

## 语法

```
AImageDecoder.decodeDrawable(input)
AImageDecoder.decodeDrawable(input, options)
```

### 参数

**`input`**

图片从哪里来，和 [`decodeBitmap()`](decodebitmap.md) 一样：项目 `assets/` 目录里的路径、[`Blob`](../blob.md)、`ArrayBuffer`、类型化数组或 `DataView`。

**`options`** <small>可选</small>

解码时的设置，成员和 [`decodeBitmap()`](decodebitmap.md#参数) 一样，只有一处不同：不能写 `mutableRequired: true`。

### 返回值

一个 `Promise`，兑现成：

- 动图（比如多帧的 GIF）：一个 [`AnimatedImageDrawable`](../animated-image-drawable.md)。解出来时没有在播，调 [`start()`](../animated-image-drawable/start.md) 开始播放。
- 别的图：一个新的 [`BitmapDrawable`](../bitmap-drawable.md)，它的 [`bitmap`](../bitmap-drawable/bitmap.md) 是解出来的图，宽高按 `options` 缩放和裁剪过。

### 异常

不当场抛。`Promise` 被拒绝的情况和 [`decodeBitmap()`](decodebitmap.md#异常) 一样，报错的开头是 `Failed to execute 'decodeDrawable' on 'AImageDecoder': `。另外一种：

**`TypeError`**

- `options` 里写了 `mutableRequired: true`：`Failed to execute 'decodeDrawable' on 'AImageDecoder': a drawable cannot be decoded as mutable; use decodeBitmap()`。

## 说明

结果是哪一种要等解码完才知道。要分开处理时用 `instanceof` 判断：

```js
const d = await AImageDecoder.decodeDrawable('images/banner.webp');
if (d instanceof AnimatedImageDrawable) {
  d.start();
}
```

不确定一张图是不是动图、又只要静态的一帧时，用 [`decodeBitmap()`](decodebitmap.md)：它对动图只解第一帧。

## 示例

```js
application.addEventListener('activitycreate', async (e) => {
  const spinner = new ImageView();
  spinner.layout = { width: 48, height: 48 };
  e.activity.contentView = spinner;

  // 文件在项目的 assets/images/spin.gif
  const d = await AImageDecoder.decodeDrawable('images/spin.gif');
  spinner.drawable = d;
  if (d instanceof AnimatedImageDrawable) d.start();
});
```

**效果**：页面上的 48 × 48 dp 的视图里播放 `spin.gif`，按文件里写的次数循环。

```js
const still = await AImageDecoder.decodeDrawable('images/halves.png', { targetSize: { width: 20, height: 15 } });
if (still instanceof BitmapDrawable) {
  console.log(still.bitmap?.width);
}
```

**结果**：`assets/images/halves.png` 是 40 × 30 的 PNG 时，控制台输出 `20`。

## 对应的 Android API

`ImageDecoder.decodeDrawable(ImageDecoder.Source, ImageDecoder.OnHeaderDecodedListener)`。和 [`decodeBitmap()`](decodebitmap.md#对应的-android-api) 一样，来源直接传，返回 `Promise`，设置写成 `options`。Java 的 `ImageDecoder.decodeDrawable()` 对静态图返回 `BitmapDrawable`，这里也是。

## 参见

- [`AnimatedImageDrawable`](../animated-image-drawable.md)：播放、停止动图
- [`BitmapDrawable`](../bitmap-drawable.md)：静态图的结果
- [`AImageDecoder.decodeBitmap()`](decodebitmap.md)：只要一张 `Bitmap`
- [显示图片](../../guides/images.md)
