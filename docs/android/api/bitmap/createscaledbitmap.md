---
type: reference
native: "android.graphics.Bitmap#createScaledBitmap"
---

# `Bitmap.createScaledBitmap()` 静态方法

**`Bitmap.createScaledBitmap()`** 静态方法把一张图缩放成指定的宽高，得到一张新的 [`Bitmap`](../bitmap.md)。原来的图不变。

## 语法

```
Bitmap.createScaledBitmap(src, { width, height })
Bitmap.createScaledBitmap(src, { width, height, filter })
```

### 参数

**`src`**

要缩放的 `Bitmap`。

**`options.width`**

新图的宽，大于 0 的整数，单位是像素。小数去掉小数部分。必须写。

**`options.height`**

新图的高，大于 0 的整数，单位是像素。必须写。

**`options.filter`** <small>可选</small>

布尔值，缩放时是否在相邻像素之间插值。不写是 `true`：放大、缩小后的图更平滑。`false` 时每个新像素取最近的那个原像素，放大后能看到一个个方块。

### 返回值

一个新的 `Bitmap`，宽高是 `width` × `height`。宽高比和原图不一样时，图会变形。

一种情况例外：`src` 不能改（[`isMutable`](ismutable.md) 是 `false`）、宽高又和原图一样时，返回的就是 `src` 本身。

方法是同步的：直接返回新图，不是 `Promise`。

### 异常

报错的开头都是 `Failed to execute 'createScaledBitmap' on 'Bitmap': `，下面只写后半句。

**`TypeError`**

- 少传参数：`2 arguments required, but only 1 present.`
- `src` 不是 `Bitmap`：`expected a Bitmap, got Object`。
- 第二个参数不是对象，比如照 Java 按位置传 `createScaledBitmap(src, 80, 60, true)`：`parameter 2 is not of type 'object'.`
- 少了 `width` 或 `height`：`required member height is undefined.`
- 宽高不是有限的数：`width: expected a finite number, got "a"`。

**`RangeError`**

宽或高不大于 0：`width: expected an integer greater than 0, got 0`。

**`DOMException`（`InvalidStateError`）**

`src` 已经 [`recycle()`](recycle.md) 了：`the bitmap has been recycled`。

## 说明

要一张小一点的图来显示，推荐在解码时就用 [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) 的 `targetSize` 或 `targetSampleSize`：不用先解码出原图，内存里不会同时有两张图。

## 示例

```js
const photo = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const big = Bitmap.createScaledBitmap(photo, { width: 80, height: 60 });
console.log(big.width, big.height, big === photo);
console.log(big.getPixel(10, 10), big.getPixel(70, 50));
```

**结果**：`assets/images/halves.png` 是左红右蓝的 40 × 30 的图时，控制台先输出 `80 60 false`，再输出 `#ff0000 #0000ff`。

```js
const gpu = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'hardware' });
const same = Bitmap.createScaledBitmap(gpu, { width: gpu.width, height: gpu.height });
console.log(same === gpu);
```

**结果**：控制台输出 `true`。显存里的图不能改，缩放成原来的大小得到的是它本身。

## 对应的 Android API

`Bitmap.createScaledBitmap(Bitmap src, int dstWidth, int dstHeight, boolean filter)`。宽高和 `filter` 写成 options 对象；Java 的 `filter` 必须传，这里不写是 `true`。

## 参见

- [`Bitmap.createBitmap()`](createbitmap.md)：裁出一块
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md)：解码时就缩小
