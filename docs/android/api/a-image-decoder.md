---
type: reference
native: android.graphics.ImageDecoder
---

# `AImageDecoder`

**`AImageDecoder`** 在后台线程异步解码图片文件或内存字节，返回 [`Bitmap`](bitmap.md)、[`Drawable`](drawable.md)（静态图为 [`BitmapDrawable`](bitmap-drawable.md)，动图为 [`AnimatedImageDrawable`](animated-image-drawable.md)）或图片头信息 [`AImageDecoder.ImageInfo`](#静态属性)。

因为 Web 标准已有 `ImageDecoder`，Android 原生 `android.graphics.ImageDecoder` 在 JS 中命名为 `AImageDecoder`。尺寸与裁剪坐标单位均为像素（px）。

**继承关系**：没有父类。

怎么按视图尺寸采样解码、加载网络图片和本地文件图片，见指南[显示图片](../guides/images.md)。

## 构造函数

不能用 `new` 创建。`new AImageDecoder()` 与 `new AImageDecoder.ImageInfo()` 均抛 `TypeError`。

## 静态属性

| 属性 | 说明 |
| --- | --- |
| `AImageDecoder.ImageInfo` | `decodeHeader()` 返回的图片元信息类，只读属性包括 `width`（px）、`height`（px）、`mimeType`（字符串）、`isAnimated`（布尔值）、`colorSpace`（字符串或 `null`） |

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `AImageDecoder.isMimeTypeSupported(mimeType)` | 同步查询系统是否支持解码该 MIME 类型（传非字符串抛 `TypeError`） |
| `AImageDecoder.decodeHeader(source)` | 异步只读图片头信息，返回 `Promise<AImageDecoder.ImageInfo>` |
| `AImageDecoder.decodeBitmap(source, options?)` | 异步解码为 [`Bitmap`](bitmap.md)（动图取第一帧），返回 `Promise<Bitmap>` |
| `AImageDecoder.decodeDrawable(source, options?)` | 异步解码为 [`Drawable`](drawable.md)（动图返回 [`AnimatedImageDrawable`](animated-image-drawable.md)），返回 `Promise<Drawable>` |

## 来源与解码选项

`source`（`ImageDecoderSource`）支持：

- 非空字符串：相对项目 `assets/` 的路径（如 `'images/halves.png'`）、`application.fileSystem.assets + '/...'` 或绝对文件路径（以 `'/'` 开头）。
- [`Blob`](blob.md)。
- `ArrayBuffer` 或 `ArrayBufferView`（如 `Uint8Array`）。

`options`（`ImageDecoderOptions`）全部字段可选：

| 选项 | 说明 |
| --- | --- |
| `targetSize` | 目标像素尺寸 `{ width, height }`（正整数）；与 `targetSampleSize` 互斥，同时传会以 `TypeError` 拒绝 |
| `targetSampleSize` | 整数采样率（`> 0`，如 `2` 表示解码为原图 1/2 宽高）；`<= 0` 以 `RangeError` 拒绝 |
| `crop` | 裁剪区域 [`Rect`](rect.md) 或 `{ left, top, right, bottom }`（非负整数 px 且 `right > left`、`bottom > top`） |
| `allocator` | 像素内存分配器：`'default'`、`'software'`、`'sharedMemory'` 或 `'hardware'`；默认会返回硬件位图（不可直接用于软件 `Canvas.drawBitmap()` 或读取像素，需要时请显式传 `'software'`） |
| `memorySizePolicy` | 内存策略：`'default'` 或 `'lowRam'` |
| `mutable` | 是否解码为可变 [`Bitmap`](bitmap.md)（布尔值） |
| `unpremultiplied` | 是否保留未预乘 alpha 的像素颜色（布尔值） |
| `decodeAsAlphaMask` | 是否按单通道 alpha 蒙版解码（布尔值） |

常见拒绝错误：

- 源文件不存在或读取失败：`DOMException`（`NotFoundError`）。
- 字节流损坏或格式不支持：`DOMException`（`EncodingError`）。
- `source` 类型非法或 `targetSize` 与 `targetSampleSize` 冲突：`TypeError`。
- `targetSampleSize <= 0` 或 `crop` 边界无效：`RangeError`。

## 示例

```js
const info = await AImageDecoder.decodeHeader('images/halves.png');
console.log(info.width, info.height, info.mimeType, info.isAnimated);

const bmp = await AImageDecoder.decodeBitmap('images/halves.png', {
  crop: new Rect(20, 0, 40, 30),
  allocator: 'software',
});
```

## 对应的 Android API

`android.graphics.ImageDecoder`。

## 参见

- [`Bitmap`](bitmap.md)
- [`AnimatedImageDrawable`](animated-image-drawable.md)
- [`BitmapDrawable`](bitmap-drawable.md)
- [`Rect`](rect.md)
- [显示图片](../guides/images.md)
