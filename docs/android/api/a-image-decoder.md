---
type: reference
native: android.graphics.ImageDecoder
status: partial
---

# `AImageDecoder`

**`AImageDecoder`** 把图片文件解码成能显示的图：[`Bitmap`](bitmap.md)，或者能直接写进 [`ImageView`](image-view.md) 的 [`BitmapDrawable`](bitmap-drawable.md)、[`AnimatedImageDrawable`](animated-image-drawable.md)。它能读 PNG、JPEG、WebP、GIF、HEIF 等格式。

它就是 Android 的 `ImageDecoder`。Web 上已经有一个叫 `ImageDecoder` 的接口，所以在 JS 里名字前面加了 `A`，见[原生类](native-classes.md#类名和成员名)。全局上没有 `ImageDecoder` 这个名字。

`AImageDecoder` 只有静态方法。图片从哪里来，直接作为第一个参数传：

- 字符串：相对于项目 `assets/` 目录的路径。文件在 `<项目>/assets/images/photo.png` 时写 `'images/photo.png'`。
- [`Blob`](blob.md)：比如 [`fetch()`](fetch.md) 下载下来、用 `res.blob()` 读成的图片。
- `ArrayBuffer`，或者 `Uint8Array` 这类类型化数组、`DataView`。类型化数组和 `DataView` 只读它看得到的那一段字节。

解码在后台进行，三个解码的方法都返回 `Promise`，等待时界面照常响应。参数写错、文件不存在、内容不是图片，`Promise` 都以错误被拒绝，不会当场抛。图片的宽高、解码的尺寸、裁剪的范围，单位都是像素，见[单位](units.md#图片的像素)。

**继承关系**：没有父类。

怎么读项目里的图、按显示的大小解码、解码从网络下载的图，见指南[显示图片](../guides/images.md)。

## 构造函数

不能用 `new` 创建。`new AImageDecoder()` 抛：

```
TypeError: Illegal constructor: AImageDecoder cannot be constructed; use AImageDecoder.decodeBitmap() or AImageDecoder.decodeDrawable()
```

## 静态属性

| 属性 | 说明 |
| --- | --- |
| [`AImageDecoder.ImageInfo`](a-image-decoder/imageinfo.md) <small>只读</small> | `decodeHeader()` 的结果的类：图的宽高、类型、是不是动图 |

## 静态方法

| 方法 | 说明 |
| --- | --- |
| [`AImageDecoder.decodeHeader()`](a-image-decoder/decodeheader.md) | 只读图的开头，得到宽高、类型、是不是动图，不解码像素 |
| [`AImageDecoder.decodeBitmap()`](a-image-decoder/decodebitmap.md) | 解码成一个 `Bitmap`。动图得到第一帧 |
| [`AImageDecoder.decodeDrawable()`](a-image-decoder/decodedrawable.md) | 解码成能写进 `ImageView` 的 `Drawable`。动图得到 `AnimatedImageDrawable` |
| [`AImageDecoder.isMimeTypeSupported()`](a-image-decoder/ismimetypesupported.md) | 某种图片类型能不能解码 |

## 解码时的设置

`decodeBitmap()` 和 `decodeDrawable()` 的第二个参数是一个可以不传的 options 对象，尺寸都是像素：

| 成员 | 作用 |
| --- | --- |
| `targetSize` | 解码成这个宽高 |
| `targetSampleSize` | 解码成原图的 1/n |
| `crop` | 只解码图的一部分 |
| `allocator` | 像素放在哪种内存里 |
| `memorySizePolicy` | 是否允许系统用更省内存的格式 |
| `mutableRequired` | 解码成可以改的 `Bitmap`（只有 `decodeBitmap()`） |
| `unpremultipliedRequired` | 颜色分量不预先乘透明度 |
| `decodeAsAlphaMaskEnabled` | 把单通道的灰度图当成透明度蒙版 |

每一项的取值和写错时的报错见 [`decodeBitmap()`](a-image-decoder/decodebitmap.md)。

## 示例

### 读图的大小，再按需要解码

```js
const info = await AImageDecoder.decodeHeader('images/photo.jpg');
console.log(info.size.width, info.size.height, info.mimeType);

// 宽超过 1000 像素的图，解码成原图的 1/4
const options = info.size.width > 1000 ? { targetSampleSize: 4 } : {};
const bitmap = await AImageDecoder.decodeBitmap('images/photo.jpg', options);
console.log(bitmap.width, bitmap.height);
```

**结果**：`assets/images/photo.jpg` 是 4000 × 3000 的 JPEG 时，控制台先输出 `4000 3000 image/jpeg`，再输出 `1000 750`。

### 文件不存在

```js
try {
  await AImageDecoder.decodeBitmap('images/missing.png');
} catch (err) {
  console.log(err instanceof Error, err.name);
}
```

**结果**：`assets/images/missing.png` 不存在时，控制台输出 `true FileNotFoundException`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `ImageDecoder.createSource(assets, "images/photo.png")` 再 `decodeBitmap(source)` | `await AImageDecoder.decodeBitmap('images/photo.png')` |
| `ImageDecoder.createSource(byteBuffer)` | 直接传 `Blob`、`ArrayBuffer` 或类型化数组 |
| `decodeBitmap(source, (decoder, info, src) -> decoder.setTargetSize(w, h))` | `decodeBitmap(input, { targetSize: { width: w, height: h } })` |
| `decoder.setCrop(new Rect(l, t, r, b))` | `{ crop: { x: l, y: t, width: r - l, height: b - t } }` |
| `decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE)` | `{ allocator: 'software' }` |
| `ImageDecoder.isMimeTypeSupported("image/webp")` | `AImageDecoder.isMimeTypeSupported('image/webp')` |

Java 的解码是同步的，在 JS 里都返回 `Promise`，在后台解码。Java 在 `OnHeaderDecodedListener` 里调的那些设置方法，在 JS 里写成第二个参数的成员。

## 参见

- [显示图片](../guides/images.md)：读项目里的图、按显示的大小解码、从网络下载的图
- [`Bitmap`](bitmap.md)：`decodeBitmap()` 的结果
- [`BitmapDrawable`](bitmap-drawable.md)、[`AnimatedImageDrawable`](animated-image-drawable.md)：`decodeDrawable()` 的结果
- [`ImageView`](image-view.md)：显示解码出来的图
