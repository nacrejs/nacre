---
type: reference
native: "android.graphics.Bitmap#setDensity"
---

# `Bitmap`：`density` 属性

**`density`** 属性是这张图每英寸多少像素。显示它的 [`BitmapDrawable`](../bitmap-drawable.md) 按它算出图上一个像素在屏幕上占多大。

## 值

大于 0 的整数，或者 `null`。

- 可读：是。
- 可写：是。
- [`AImageDecoder.decodeBitmap()`](../a-image-decoder/decodebitmap.md) 解出来的图是 `null`。
- `null`：没设。图上一个像素是屏幕上一个像素，图在屏幕上的大小随手机的屏幕密度变。
- `160`：图上一个像素是 1 [dp](../units.md)。
- 别的数按比例换算：图上 `density / 160` 个像素是 1 dp。比如 `480` 时 3 个像素是 1 dp，一张 300 像素宽的图显示成 100 dp。

它决定的是图本来的大小：[`ImageView`](../image-view.md) 的宽高是 `'wrapContent'` 时视图有多大，[`scaleType`](../image-view/scaletype.md) 是 `'center'`、`'matrix'` 这类不缩放的取值时图画多大。`ImageView` 的宽高写成固定的 dp、`scaleType` 是 `'fitCenter'`、`'centerCrop'` 这类缩放到视图大小的取值时，图在屏幕上的大小和 `density` 无关。

在 Pixel 6（Android 17，1 dp 是 2.625 个像素）上实测，一张 40 像素宽的图放进宽是 `'wrapContent'` 的 `ImageView`：

| `density` | 视图排出来的宽 |
| --- | --- |
| `160` | 40 dp |
| `null` | 15.24 dp（40 个屏幕像素） |

用户在系统设置里改了显示大小之后，`160` 的那张还是 40 dp，`null` 的那张还是 40 个屏幕像素，换算成 dp 跟着变。

推荐在把图交给 `BitmapDrawable` 之前设好 `density`。

### 写错时

- 不是有限的数（`'abc'`、`NaN`）：抛 `TypeError`，比如 `density: expected a finite number, got "abc"`。
- 0 或负数：抛 `RangeError`，比如 `density: expected an integer greater than 0, got 0`。表示「没设」写 `null`，不写 0。
- 抛了之后值不变。字符串里的数照常转换：`'480'` 得到 480；小数去掉小数部分。`undefined` 等于 `null`。

## 示例

```js
// 设计稿按 3 倍图出的图标：96 像素宽，想显示成 32 dp
const bitmap = await AImageDecoder.decodeBitmap('images/icon@3x.png');
bitmap.density = 480;
const icon = new ImageView();
icon.layout = { width: 'wrapContent', height: 'wrapContent' };
icon.drawable = new BitmapDrawable(bitmap);
console.log(bitmap.density);
```

**结果**：控制台输出 `480`。`icon` 放进页面后宽 32 dp。

```js
const bitmap = await AImageDecoder.decodeBitmap('images/halves.png');
console.log(bitmap.density);
bitmap.density = 160;
bitmap.density = null;
console.log(bitmap.density);
```

**结果**：控制台先输出 `null`，再输出 `null`。

## 对应的 Android API

`Bitmap.setDensity(int)` 和 `getDensity()`。Java 用 `Bitmap.DENSITY_NONE`（0）表示没设，这里是 `null`，写 0 抛 `RangeError`。

## 参见

- [`BitmapDrawable`](../bitmap-drawable.md)：按 `density` 显示图
- [单位](../units.md)：dp 和屏幕像素
- [显示图片](../../guides/images.md)
