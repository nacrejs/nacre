---
type: reference
native: android.graphics.Bitmap
---

# `Bitmap`

**`Bitmap`** 表示内存里的一张位图：宽 × 高个像素的数据。支持单像素与批量 RGBA 像素读写、缩放、复制、编码成 `Blob` 以及主动回收内存。

`Bitmap` 不是视图，尺寸和坐标单位为像素（px），像素颜色使用 32 位 ARGB 整数（见 [`Color`](color.md)）。要显示在屏幕上，可将它传给 [`ImageView.setImageBitmap()`](image-view.md) 或包成 [`BitmapDrawable`](bitmap-drawable.md)。

**继承关系**：没有父类。

怎么解码和显示图片，见指南[显示图片](../guides/images.md)。

## 构造函数

不能用 `new` 创建。`new Bitmap()` 抛 `TypeError`。

可通过 [`Bitmap.createBitmap()`](#静态方法)、[`Bitmap.createScaledBitmap()`](#静态方法)、[`AImageDecoder.decodeBitmap()`](a-image-decoder.md) 或 [`BitmapFactory`](bitmap-factory.md) 获取 `Bitmap` 实例。

## 静态属性

| 常量 | 说明 |
| --- | --- |
| `Bitmap.DENSITY_NONE` | 表示未指定密度（`0`） |

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `Bitmap.createBitmap(width, height, config)` | 创建指定宽高（px）与像素格式（`BitmapConfig`）的可变空白位图 |
| `Bitmap.createScaledBitmap(src, dstWidth, dstHeight, filter)` | 按目标宽高（px）缩放出新位图；`filter` 控制是否启用双线性过滤 |

`BitmapConfig` 可选值：`'argb8888'`、`'rgb565'`、`'alpha8'`、`'argb4444'`、`'rgbaF16'`、`'rgba1010102'`、`'hardware'`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `width` | 宽度，px |
| `height` | 高度，px |
| `config` | 像素格式（`BitmapConfig \| null`），可写入新的 `BitmapConfig` |
| `density` | 像素密度（DPI） |
| `hasAlpha` | 是否有透明通道 |
| `isMutable` <small>只读</small> | 像素是否可变 |
| `isPremultiplied` <small>只读</small> | RGB 通道是否已预乘 alpha |
| `isRecycled` <small>只读</small> | 是否已调用 `recycle()` 释放像素内存 |
| `byteCount` <small>只读</small> | 像素数据占用的字节数 |
| `allocationByteCount` <small>只读</small> | 为像素数据实际分配的字节数 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `getPixel(x, y)` | 读取 `(x, y)` 处像素的 32 位 ARGB 整数颜色 |
| `setPixel(x, y, color)` | 写入 `(x, y)` 处像素的 32 位 ARGB 整数颜色 |
| `eraseColor(c)` | 用 32 位 ARGB 整数颜色填充整张位图 |
| `getPixels(rect?)` | 异步读取整图或指定区域像素，返回 `Promise<Uint8ClampedArray>`（按 RGBA 字节排列） |
| `setPixels(data, rect?)` | 异步写入 `ArrayBuffer` 或 `ArrayBufferView` 的 RGBA 像素数据，返回 `Promise<void>` |
| `copy(config, isMutable)` | 按指定格式和可变性复制一张新 `Bitmap` |
| `compress(format, quality?)` | 同步编码为 [`Blob`](blob.md)；`format` 为 `'jpeg'`、`'png'`、`'webpLossy'`、`'webpLossless'`（Android 11 起支持 WebP 有损/无损）；`quality` 为 `0..100` 整数（默认 `92`，小数向零截断，超范围抛 `RangeError`，`NaN`/`Infinity` 抛 `TypeError`） |
| `hasMipMap()` / `setHasMipMap(hasMipMap)` | 读取或设置是否生成 mipmap |
| `recycle()` | 立即释放像素内存 |

## 批量像素格式与错误行为

`getPixels(rect?)` 与 `setPixels(data, rect?)` 中的 `rect` 支持：

- [`Rect`](rect.md) 或 `{ left, top, right, bottom }`
- `{ x, y, width, height }`
- 省略或传 `null`/`undefined` 表示整张位图

返回的字节数组每像素占 4 字节，依次为 `R`、`G`、`B`、`A`（`0..255`，未预乘）。

常见拒绝错误：

- 位图已 `recycle()` 或 `config === 'hardware'`：`Promise` 以 `DOMException`（`InvalidStateError`）拒绝。
- 对不可变位图调 `setPixels()`：`Promise` 以 `DOMException`（`NoModificationAllowedError`）拒绝。
- `rect` 越界、宽高非正或 `data` 字节长度不等于 `width * height * 4`：`Promise` 以 `RangeError` 拒绝。

## 示例

```js
const bmp = Bitmap.createBitmap(64, 64, 'argb8888');
const canvas = new Canvas(bmp);
canvas.drawColor(Color.WHITE);

const pngBlob = bmp.compress('png');
const jpgBlob = bmp.compress('jpeg', 85);
console.log(pngBlob.type, jpgBlob.size);
```

## 对应的 Android API

`android.graphics.Bitmap`。

## 参见

- [`AImageDecoder`](a-image-decoder.md)
- [`BitmapFactory`](bitmap-factory.md)
- [`BitmapDrawable`](bitmap-drawable.md)
- [`Canvas`](canvas.md)
- [`Color`](color.md)
