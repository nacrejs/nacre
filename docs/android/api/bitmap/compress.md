---
type: reference
native: "android.graphics.Bitmap#compress"
---

# `Bitmap`：`compress()` 方法

**`compress()`** 方法把图编码成一个 JPEG、PNG 或 WebP 图片文件，得到文件内容的 [`Blob`](../blob.md)。

## 语法

```
compress({ format })
compress({ format, quality })
```

### 参数

**`options.format`**

文件的格式，必须写：

| 取值 | 格式 | `Blob` 的 `type` |
| --- | --- | --- |
| `'jpeg'` | JPEG：有损，不存透明度 | `'image/jpeg'` |
| `'png'` | PNG：无损 | `'image/png'` |
| `'webpLossy'` | WebP 的有损压缩 | `'image/webp'` |
| `'webpLossless'` | WebP 的无损压缩 | `'image/webp'` |

**`options.quality`** <small>可选</small>

0 到 100 之间的整数（传入小数时向零取整）：有损的格式保留多少细节。越大越接近原图，文件也越大。不写是 `92`。

只对 `'jpeg'` 和 `'webpLossy'` 起作用。`'png'` 和 `'webpLossless'` 不管它：`'png'` 怎么写得到的文件都一样，`'webpLossless'` 总是按文件最小的那一档编码。写了也要在 0 到 100 之间，否则一样被拒绝。

### 返回值

一个 `Promise`，兑现成一个 [`Blob`](../blob.md)：图片文件的全部内容，`type` 见上表。

编码的是调用那一刻的像素：调用之后再改这张图，不影响得到的文件。

### 异常

不当场抛。下面的情况 `Promise` 被拒绝，报错的开头都是 `Failed to execute 'compress' on 'Bitmap': `，下面只写后半句。

**`TypeError`**

- 没传参数：`1 argument required, but only 0 present.`
- 参数不是对象，比如照 Java 按位置传 `compress('jpeg', 90)`：`expected an object, got "jpeg"`。
- 没写 `format`：`required member format is undefined.`
- `format` 写了不认识的名字：`format has no value "gif"; expected one of: jpeg / png / webpLossy / webpLossless`。
- `quality` 不是有限的数：`quality: expected a finite number, got "abc"`。

**`RangeError`**

- `quality` 不在 0 到 100 之间：`quality: expected an integer between 0 and 100, got 101`。
- 内存放不下：`message` 以 `out of memory` 开头，没有上面那个开头。

**`DOMException`（`InvalidStateError`）**

图已经 [`recycle()`](recycle.md) 了：`the bitmap has been recycled`。

**`DOMException`（`EncodingError`）**

Android 编码失败：`compress: the bitmap could not be encoded`，没有上面那个开头。

## 说明

- 编码在后台进行，等待时界面照常响应。大图要编一会儿：在 Pixel 6（Android 17）上，4000 × 3000 的照片编成 JPEG 要 260–290 毫秒，编成 PNG 要 2.4 秒左右。存照片推荐用 `'jpeg'`。
- 带透明度的图要保留透明度，用 `'png'`、`'webpLossy'` 或 `'webpLossless'`。
- 显存里的图（[`config`](config.md) 是 `'hardware'`）也能编码。
- 返回的 `Promise` 落定之前，这张图的 [`recycle()`](recycle.md) 抛 `InvalidStateError`。
- 得到的 `Blob` 可以直接交给 [`application.fileSystem.writeBytes()`](../file-system/writebytes.md) 存成文件，也可以当 [`fetch()`](../fetch.md) 的 `body` 上传，还可以交给 [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) 解回来。

## 示例

```js
const photo = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const png = await photo.compress({ format: 'png' });
console.log(png.type);
const back = await AImageDecoder.decodeBitmap(png, { allocator: 'software' });
console.log(back.width, back.height, back.getPixel(0, 0), back.getPixel(39, 0));
```

**结果**：`assets/images/halves.png` 是左半边红、右半边蓝的 40 × 30 的图时，控制台先输出 `image/png`，再输出 `40 30 #ff0000 #0000ff`：PNG 无损，解回来像素一样。

```js
const canvas = Bitmap.createBitmap({ width: 64, height: 64 });
canvas.eraseColor('#3366cc');
const jpeg = await canvas.compress({ format: 'jpeg', quality: 80 });
const fs = application.fileSystem;
await fs.writeBytes(fs.files + '/blue.jpg', jpeg);
console.log(jpeg.type);
```

**结果**：控制台输出 `image/jpeg`。App 的 [`files`](../file-system/files.md) 目录里多了一个 `blue.jpg`。

## 对应的 Android API

`Bitmap.compress(Bitmap.CompressFormat format, int quality, OutputStream stream)`。写法差在这几处：

- Java 把文件写进调用者给的 `OutputStream`，返回是否成功；这里兑现成一个 `Blob`，失败时以 `EncodingError` 拒绝。
- Java 在调用的线程上同步编码，这里在后台编码，返回 `Promise`。
- `format` 和 `quality` 写成 options 对象，`quality` 可以不写。
- Java 的 `quality` 是 0–100 的整数；这里也是 0–100 的整数（不写默认 92，传小数时只取整数部分）。`'webpLossless'` 总是交 100。
- `Bitmap.CompressFormat.JPEG` 写成 `'jpeg'`，`PNG` 写成 `'png'`，`WEBP_LOSSY` 写成 `'webpLossy'`，`WEBP_LOSSLESS` 写成 `'webpLossless'`。

## 参见

- [`Blob`](../blob.md)：得到的文件内容
- [`writeBytes()`](../file-system/writebytes.md)：把 `Blob` 存成文件
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md)：把图片文件解码成 `Bitmap`
