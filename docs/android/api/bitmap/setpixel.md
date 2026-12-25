---
type: reference
native: "android.graphics.Bitmap#setPixel"
---

# `Bitmap`：`setPixel()` 方法

**`setPixel()`** 方法把图上一个像素改成指定的颜色。

## 语法

```
setPixel(x, y, color)
```

### 参数

**`x`**

整数，像素所在的列，单位是像素。0 是最左边一列，最大是 [`width`](width.md) − 1。小数去掉小数部分，字符串里的数照常转换。

**`y`**

整数，像素所在的行，单位是像素。0 是最上面一行，最大是 [`height`](height.md) − 1。

**`color`**

颜色字符串，比如 `'#ff0000'`、`'rgba(0, 0, 255, 0.5)'`，写法见[颜色](../colors.md)。颜色按写的值存进去，不乘以透明度：写 `'#0000ff80'`，[`getPixel()`](getpixel.md) 读回 `'#0000ff80'`。

### 返回值

无（`undefined`）。方法是同步的：返回时像素已经改好。

### 异常

报错的开头都是 `Failed to execute 'setPixel' on 'Bitmap': `，下面只写后半句。

**`TypeError`**

- 少传参数：`3 arguments required, but only 2 present.`
- 坐标不是有限的数：`expected a finite number, got "a"`。
- 颜色写错：`"reddish" is not a valid color`。

**`RangeError`**

坐标在图外面，包括负数：`(4, 0) is outside the bitmap (4 × 3)`。

**`DOMException`（`NoModificationAllowedError`）**

图不能改（[`isMutable`](ismutable.md) 是 `false`）：`the bitmap is immutable; copy({ isMutable: true }) it first`。

**`DOMException`（`InvalidStateError`）**

- 图已经 [`recycle()`](recycle.md) 了：`the bitmap has been recycled`。
- 图放在显存里（[`config`](config.md) 是 `'hardware'`）：`the pixels of a bitmap with config 'hardware' cannot be changed`。

## 说明

- 要改一整块像素，用 [`setPixels()`](setpixels.md) 一次写进去；整张图改成一个颜色，用 [`eraseColor()`](erasecolor.md)。
- 图存不下的信息写进去之后会丢掉：`config` 是 `'rgb565'` 的图没有透明度；[`isPremultiplied`](ispremultiplied.md) 是 `true` 的图里，透明度是 0 的像素不留颜色，读回来是 `'#00000000'`。
- 要改一张不能改的图（比如解码出来的），先用 [`copy()`](copy.md) 复制一张能改的：`copy({ isMutable: true })`。
- 图正在页面上的视图里显示时（`ImageView` 的图、视图的背景或前景，包括套在别的 Drawable 里的），改完之后显示它的视图自己会重画，下一帧屏幕上就是新的像素，不用另外通知视图。

## 示例

```js
const bitmap = Bitmap.createBitmap({ width: 4, height: 3 });
bitmap.setPixel(0, 0, '#00ff00');
bitmap.setPixel(1, 0, '#0000ff80');
console.log(bitmap.getPixel(0, 0), bitmap.getPixel(1, 0), bitmap.getPixel(2, 0));
```

**结果**：控制台输出 `#00ff00 #0000ff80 #00000000`。没改的像素还是空白图原来的全透明。

```js
const decoded = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
try {
  decoded.setPixel(0, 0, '#ffffff');
} catch (err) {
  console.log(err.name);
}
const editable = decoded.copy({ isMutable: true });
editable.setPixel(0, 0, '#ffffff');
console.log(editable.getPixel(0, 0), decoded.getPixel(0, 0));
```

**结果**：控制台先输出 `NoModificationAllowedError`：解码出来的图默认不能改。再输出 `#ffffff #ff0000`：改的是复制出来的那张，原来的图不变。

## 对应的 Android API

`Bitmap.setPixel(int x, int y, int color)`。Java 的颜色是 ARGB 整数，这里是颜色字符串。Java 对不能改的图抛 `IllegalStateException`，坐标越界抛 `IllegalArgumentException`；这里分别是 `NoModificationAllowedError` 和 `RangeError`。Java 改了像素不通知显示这张图的视图，要自己调 `invalidate()`；这里不用。

## 参见

- [颜色](../colors.md)：颜色字符串的写法
- [`getPixel()`](getpixel.md)：读一个像素
- [`setPixels()`](setpixels.md)：一次改一块
- [`isMutable`](ismutable.md)：图能不能改
