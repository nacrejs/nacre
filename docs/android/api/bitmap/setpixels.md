---
type: reference
native: "android.graphics.Bitmap#setPixels"
---

# `Bitmap`：`setPixels()` 方法

**`setPixels()`** 方法把一个字节数组写进图上的一块矩形区域，替换那里原来的像素。不传区域时写整张图。

## 语法

```
setPixels(data)
setPixels(data, rect)
```

### 参数

**`data`**

要写的像素，一个 `Uint8ClampedArray` 或 `Uint8Array`。格式和 [`getPixels()`](getpixels.md) 读出来的一样，见[像素数据](../bitmap.md#像素数据)：每个像素依次是红、绿、蓝、透明度四个字节，颜色分量不乘以透明度，一行接一行。长度必须正好是区域的宽 × 高 × 4。

调用时就把 `data` 复制下来：调用之后再改 `data`，不影响写进图里的结果。

**`rect`** <small>可选</small>

要写的区域，`{ x, y, width, height }`，单位是像素，写法和 `getPixels()` 的 `rect` 一样：四个成员都要写，区域必须整个在图里面。

不传、传 `null` 或 `undefined` 时写整张图。

### 返回值

一个 `Promise`，像素写好之后兑现成 `undefined`。兑现之后，[`getPixel()`](getpixel.md)、`getPixels()` 读到的是新的像素。

### 异常

不当场抛。下面的情况 `Promise` 被拒绝，报错的开头都是 `Failed to execute 'setPixels' on 'Bitmap': `，下面只写后半句。

**`TypeError`**

- 没传 `data`：`1 argument required, but only 0 present.`
- `data` 不是 `Uint8ClampedArray` 或 `Uint8Array`，比如普通数组：`data: expected a Uint8ClampedArray or a Uint8Array, got Array`。
- `rect` 不是对象、少了成员、成员不是有限的数，报错和 `getPixels()` 的一样，比如 `rect: required member height is undefined.`

**`RangeError`**

- `rect` 的宽或高不大于 0：`rect.width: expected an integer greater than 0, got 0`。
- 区域超出了图，包括 `x`、`y` 是负数：`the area (1, 0, 2 × 1) is outside the bitmap (2 × 2)`。
- `data` 的长度不对：`data holds 3 bytes, but the area (2 × 2) needs 16 (width × height × 4)`。

**`DOMException`（`NoModificationAllowedError`）**

图不能改（[`isMutable`](ismutable.md) 是 `false`）：`the bitmap is immutable; copy({ isMutable: true }) it first`。

**`DOMException`（`InvalidStateError`）**

- 图已经 [`recycle()`](recycle.md) 了：`the bitmap has been recycled`。
- 图放在显存里（[`config`](config.md) 是 `'hardware'`）：`the pixels of a bitmap with config 'hardware' cannot be changed`。

## 说明

- 像素在后台写，等待时界面照常响应。
- 返回的 `Promise` 落定之前，这张图的 [`recycle()`](recycle.md) 抛 `InvalidStateError`。
- 颜色按不乘透明度的值写进去：写进半透明的蓝 `0, 0, 255, 128`，`getPixel()` 读回 `'#0000ff80'`。
- 图存不下的信息写进去之后会丢掉：`config` 是 `'rgb565'` 的图没有透明度；[`isPremultiplied`](ispremultiplied.md) 是 `true` 的图里，透明度是 0 的像素不留颜色，读回来是 `0, 0, 0, 0`。
- 要改一张不能改的图（比如解码出来的），先用 [`copy()`](copy.md) 复制一张能改的：`copy({ isMutable: true })`。
- 图正在页面上的视图里显示时（`ImageView` 的图、视图的背景或前景，包括套在别的 Drawable 里的），写完之后显示它的视图自己会重画：`Promise` 兑现之后的下一帧，屏幕上就是新的像素，不用另外通知视图。

## 示例

```js
const canvas = Bitmap.createBitmap({ width: 2, height: 2 });
await canvas.setPixels(new Uint8ClampedArray([
  255, 0, 0, 255,   0, 255, 0, 255,
  0, 0, 255, 255,   0, 0, 0, 0,
]));
console.log(canvas.getPixel(0, 0), canvas.getPixel(1, 0), canvas.getPixel(0, 1), canvas.getPixel(1, 1));
```

**结果**：控制台输出 `#ff0000 #00ff00 #0000ff #00000000`：左上红、右上绿、左下蓝、右下全透明。

```js
const canvas = Bitmap.createBitmap({ width: 2, height: 2 });
canvas.eraseColor('#ff0000');
const white = new Uint8Array([255, 255, 255, 255]);
const done = canvas.setPixels(white, { x: 1, y: 1, width: 1, height: 1 });
white.fill(0);
await done;
console.log(canvas.getPixel(0, 0), canvas.getPixel(1, 1));
```

**结果**：控制台输出 `#ff0000 #ffffff`。只有右下角那个像素变成了白的；调用之后把 `white` 改成全 0，不影响写进去的结果。

## 对应的 Android API

`Bitmap.setPixels(int[] pixels, int offset, int stride, int x, int y, int width, int height)`。写法差在这几处：

- Java 收每个像素一个 ARGB 整数的 `int[]`；这里收每个像素四个字节的 `Uint8ClampedArray` 或 `Uint8Array`，顺序是红、绿、蓝、透明度。
- 没有 `offset` 和 `stride`：数组里一行紧接着一行。
- 区域写成 `rect` 对象，不传是整张图。
- Java 在调用的线程上同步写，这里在后台写，返回 `Promise`。
- Java 改了像素不通知显示这张图的视图，要自己调 `invalidate()`；这里不用。
- Java 对不能改的图、显存里的图、释放了的图都抛 `IllegalStateException`；这里不能改的图是 `NoModificationAllowedError`，另外两种是 `InvalidStateError`。区域越界 Java 抛 `IllegalArgumentException`，这里是 `RangeError`。

## 参见

- [像素数据](../bitmap.md#像素数据)：数组的格式
- [`getPixels()`](getpixels.md)：读出同样格式的数组
- [`setPixel()`](setpixel.md)：改一个像素
- [`isMutable`](ismutable.md)：图能不能改
