---
type: reference
native: android.graphics.BitmapFactory
---

# `BitmapFactory`

**`BitmapFactory`** 提供从文件路径或内存二进制数据同步解码 [`Bitmap`](bitmap.md) 的静态方法。若需要异步解码、下采样、区域裁剪或动画 `Drawable`，请使用 [`AImageDecoder`](a-image-decoder.md)。

**继承关系**：没有父类。

## 构造函数

不能用 `new` 创建。`new BitmapFactory()` 抛 `TypeError`。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `BitmapFactory.decodeFile(pathName)` | 从绝对文件路径同步解码 [`Bitmap`](bitmap.md) |
| `BitmapFactory.decodeBlob(blob)` | 从 [`Blob`](blob.md) 同步解码 `Bitmap`；无法解码返回 `null` |
| `BitmapFactory.decodeBytes(data)` | 从 [`Blob`](blob.md)、`ArrayBuffer` 或 `ArrayBufferView`（如 `Uint8Array`）同步解码 `Bitmap`；无法解码返回 `null` |

## 示例

```js
const bmp = Bitmap.createBitmap(64, 64, 'argb8888');
const pngBlob = bmp.compress('png');

const decoded = BitmapFactory.decodeBlob(pngBlob);
const bytes = new Uint8Array(await pngBlob.arrayBuffer());
const decoded2 = BitmapFactory.decodeBytes(bytes);
console.log(decoded?.width, decoded2?.height);
```

## 对应的 Android API

`android.graphics.BitmapFactory`。

## 参见

- [`Bitmap`](bitmap.md)
- [`AImageDecoder`](a-image-decoder.md)
- [`Blob`](blob.md)
