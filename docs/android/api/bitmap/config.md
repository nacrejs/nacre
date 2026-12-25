---
type: reference
native: "android.graphics.Bitmap#getConfig"
---

# `Bitmap`：`config` 属性

**`config`** 只读属性是图的像素格式：每个像素用几个字节、存哪些颜色通道、放在哪种内存里。

## 值

下面的字符串之一，或者 `null`：

| 取值 | 格式 |
| --- | --- |
| `'argb8888'` | 每个像素 4 字节：红、绿、蓝、透明度各 8 位 |
| `'rgb565'` | 每个像素 2 字节，没有透明度：红 5 位、绿 6 位、蓝 5 位 |
| `'argb4444'` | 每个像素 2 字节：四个通道各 4 位 |
| `'alpha8'` | 每个像素 1 字节，只有透明度 |
| `'rgbaF16'` | 每个像素 8 字节：四个通道各是一个 16 位的浮点数 |
| `'rgba1010102'` | 每个像素 4 字节：红、绿、蓝各 10 位，透明度 2 位。Android 13 起才有 |
| `'hardware'` | 像素放在显存里。不能改，[`getPixel()`](getpixel.md)、[`getPixels()`](getpixels.md) 读不了；用 [`copy()`](copy.md) 复制成 `'argb8888'` 才能读写像素。[`compress()`](compress.md) 能直接编码 |
| `null` | 不是上面任何一种 |

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 解码时得到哪种格式，由图片文件和 [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) 的 `allocator`、`memorySizePolicy` 决定。在 Pixel 6（Android 17）上：`allocator: 'software'` 解 PNG 得到 `'argb8888'`；`allocator: 'hardware'` 得到 `'hardware'`；`memorySizePolicy: 'lowRam'` 解不透明的 PNG 得到 `'rgb565'`。不写 `allocator` 时由系统决定。
- 格式不会变，没有变化通知。

## 示例

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'hardware' });
if (bitmap.config === 'hardware') {
  console.log('读不了像素');
}
```

**结果**：控制台输出 `读不了像素`。

```js
const small = await AImageDecoder.decodeBitmap('images/halves.png', {
  allocator: 'software',
  memorySizePolicy: 'lowRam',
});
console.log(small.config, small.byteCount);
```

**结果**：`assets/images/halves.png` 是 40 × 30 的不透明 PNG 时，控制台输出 `rgb565 2400`：每个像素 2 字节。

## 对应的 Android API

`Bitmap.getConfig()`。`Bitmap.Config.ARGB_8888` 写成 `'argb8888'`，`Bitmap.Config.RGBA_F16` 写成 `'rgbaF16'`，其余同理。

## 参见

- [`byteCount`](bytecount.md)：像素数据占多少字节
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md)：解码时选格式
