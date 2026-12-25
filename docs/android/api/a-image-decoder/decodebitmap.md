---
type: reference
native: "android.graphics.ImageDecoder#decodeBitmap"
---

# `AImageDecoder.decodeBitmap()` 静态方法

**`AImageDecoder.decodeBitmap()`** 静态方法把一张图解码成一个 [`Bitmap`](../bitmap.md)。动图得到它的第一帧。

## 语法

```
AImageDecoder.decodeBitmap(input)
AImageDecoder.decodeBitmap(input, options)
```

### 参数

**`input`**

图片从哪里来，下面几种之一：

- 字符串：相对于项目 `assets/` 目录的路径。文件在 `<项目>/assets/images/photo.png` 时写 `'images/photo.png'`。
- [`Blob`](../blob.md)：比如 `fetch()` 的响应用 `res.blob()` 读成的图片。
- `ArrayBuffer`、类型化数组（比如 `Uint8Array`）或 `DataView`。类型化数组和 `DataView` 只读它看得到的那一段字节。

**`options`** <small>可选</small>

解码时的设置。不传、传 `null`，或者某个成员是 `undefined`，都等于没写这一项。尺寸的单位都是像素，见[单位](../units.md#图片的像素)。

**`options.targetSize`**

`{ width, height }`，解码成这个宽高。两个都要写，都是大于 0 的整数，小数去掉小数部分。图会按这个宽高缩放，宽高比和原图不一样时图会变形。不能和 `targetSampleSize` 一起写。

**`options.targetSampleSize`**

大于 0 的整数 n：解码成原图宽高的 1/n。比如 40 × 30 的图写 2，得到 20 × 15。不能和 `targetSize` 一起写。

**`options.crop`**

`{ x, y, width, height }`，只解码图里的这一块：`x`、`y` 是这一块左上角的位置，0 或更大；`width`、`height` 大于 0。四个都要写。写了 `targetSize` 或 `targetSampleSize` 时，这一块的位置和大小按缩放之后的图算。

**`options.allocator`**

像素放在哪种内存里：

| 取值 | 效果 |
| --- | --- |
| `'default'` | 由系统决定（默认） |
| `'software'` | 放在普通内存里。解出来的 `Bitmap` 的 [`config`](../bitmap/config.md) 是 `'argb8888'` 这类，能用 [`getPixel()`](../bitmap/getpixel.md) 读像素 |
| `'sharedMemory'` | 放在能和别的进程共享的内存里 |
| `'hardware'` | 放在显存里。解出来的 `Bitmap` 的 `config` 是 `'hardware'`，不能改，`getPixel()` 读不了 |

**`options.memorySizePolicy`**

`'default'`（默认）或 `'lowRam'`。`'lowRam'` 允许系统用更省内存的格式：在 Pixel 6（Android 17）上，不透明的图解出来的 `config` 是 `'rgb565'`，每个像素 2 字节。

**`options.mutableRequired`**

布尔值。`true` 时解出来的 `Bitmap` 是可以改的，[`isMutable`](../bitmap/ismutable.md) 是 `true`。

**`options.unpremultipliedRequired`**

布尔值。`true` 时颜色分量不预先乘以透明度，解出来的 `Bitmap` 的 [`isPremultiplied`](../bitmap/ispremultiplied.md) 是 `false`。

**`options.decodeAsAlphaMaskEnabled`**

布尔值。`true` 时把只有一个通道的灰度图解码成透明度蒙版（`config` 是 `'alpha8'`）。对有红绿蓝三个通道的图不起作用：在 Pixel 6（Android 17）上，三通道的 PNG 照样解成 `'argb8888'`。

布尔值的成员按真假值转换：`1` 得到 `true`。

### 返回值

一个 `Promise`，兑现成一个新的 [`Bitmap`](../bitmap.md)。它的 [`density`](../bitmap/density.md) 是 `null`：放进宽高是 `'wrapContent'` 的 `ImageView` 时，图上一个像素是屏幕上一个像素。

### 异常

不当场抛。下面的情况 `Promise` 被拒绝，报错的开头都是 `Failed to execute 'decodeBitmap' on 'AImageDecoder': `，下面只写后半句。

**`TypeError`**

- 一个参数都没传：`1 argument required, but only 0 present.`
- `input` 不是上面几种：`expected a Blob, an ArrayBuffer, a typed array or a path in assets/, got 42`。
- `options` 不是对象（比如 `'big'`）：`parameter 2 is not of type 'object'.`
- `targetSize` 或 `crop` 不是对象：`targetSize: expected an object, got "big"`。
- `targetSize` 或 `crop` 少了成员：`targetSize: required member height is undefined.`。照 Java 写成 `{ left, top, right, bottom }` 的 `crop` 也是这样：`crop: required member x is undefined.`。
- 尺寸不是有限的数：`targetSize.width: expected a finite number, got "a"`。
- `targetSize` 和 `targetSampleSize` 一起写：`targetSize and targetSampleSize cannot both be given`。
- `allocator: 'hardware'` 加 `mutableRequired: true`：`a bitmap with allocator 'hardware' cannot be mutable`。
- `allocator: 'hardware'` 加 `decodeAsAlphaMaskEnabled: true`：`a bitmap with allocator 'hardware' cannot be an alpha mask`。
- `allocator`、`memorySizePolicy` 写了不认识的名字。这两条报错没有前半句，比如 `allocator has no value "gpu"; expected one of: default / software / sharedMemory / hardware`。

**`RangeError`**

- `targetSize` 的宽或高、`targetSampleSize`、`crop` 的宽或高不大于 0：比如 `targetSize.width: expected an integer greater than 0, got 0`。
- `crop` 的 `x` 或 `y` 是负数：`crop.x: expected an integer not less than 0, got -1`。

**`Error`**

系统解码失败时，`Promise` 以一个 `Error` 被拒绝，`name` 是系统给的异常名：

- `'FileNotFoundException'`：`assets/` 里没有这个文件。
- `'DecodeException'`：内容不是认得出来的图片。
- `'IllegalStateException'`：`crop` 超出了图的范围（按缩放之后的大小算）。

## 说明

解码在后台进行，等待时界面照常响应。同一个路径可以解码任意多次，每次得到一个新的 `Bitmap`。

图要显示在一个固定大小的视图里时，推荐用 `targetSize` 或 `targetSampleSize` 解码成接近视图在屏幕上的像素数，不要先解码原图再缩小：解出来的图小，占的内存就少。视图的像素数是它的 dp 数乘以页面配置的 [`density`](../configuration/density.md)。

## 示例

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png', {
  allocator: 'software',
  targetSize: { width: 20, height: 15 },
});
console.log(bitmap.width, bitmap.height, bitmap.config);
```

**结果**：`assets/images/halves.png` 是 40 × 30 的 PNG 时，控制台输出 `20 15 argb8888`。

```js
// 只要右半边
const right = await AImageDecoder.decodeBitmap('images/halves.png', {
  crop: { x: 20, y: 0, width: 20, height: 30 },
});
console.log(right.width + '×' + right.height);
```

**结果**：控制台输出 `20×30`。

```js
try {
  // 两种缩小的写法只能写一种
  await AImageDecoder.decodeBitmap('images/halves.png', { targetSize: { width: 20, height: 15 }, targetSampleSize: 2 });
} catch (err) {
  console.log(String(err));
}
```

**结果**：控制台输出 `TypeError: Failed to execute 'decodeBitmap' on 'AImageDecoder': targetSize and targetSampleSize cannot both be given`。

## 对应的 Android API

`ImageDecoder.decodeBitmap(ImageDecoder.Source, ImageDecoder.OnHeaderDecodedListener)`。写法差在这几处：

- 来源直接传，不用先 `ImageDecoder.createSource()`；路径相对于项目的 `assets/` 目录，不传 `AssetManager`。
- Java 是同步的，这里返回 `Promise`，在后台解码。
- Java 在 `OnHeaderDecodedListener` 里调的 `setTargetSize()`、`setTargetSampleSize()`、`setCrop()`、`setAllocator()`、`setMemorySizePolicy()`、`setMutableRequired()`、`setUnpremultipliedRequired()`、`setDecodeAsAlphaMaskEnabled()`，写成 `options` 的成员。
- `crop` 是 `{ x, y, width, height }`，不是 `Rect` 的左上右下。
- `ImageDecoder.ALLOCATOR_SOFTWARE` 写成 `'software'`，`ImageDecoder.MEMORY_POLICY_LOW_RAM` 写成 `'lowRam'`。
- 冲突的组合在 JS 里当场查出来，`Promise` 以 `TypeError` 被拒绝；Java 到解码时才抛 `IllegalStateException`。

## 参见

- [`Bitmap`](../bitmap.md)：解出来的图
- [`AImageDecoder.decodeHeader()`](decodeheader.md)：先读宽高，再决定解码多大
- [`AImageDecoder.decodeDrawable()`](decodedrawable.md)：解码成能直接显示的 `Drawable`，动图能播
- [显示图片](../../guides/images.md)
