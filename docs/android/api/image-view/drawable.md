---
type: reference
native: "android.widget.ImageView#setImageDrawable"
---

# `ImageView`：`drawable` 属性

**`drawable`** 属性是 `ImageView` 显示的内容。

## 值

一个 [`Drawable`](../drawable.md)，或者 `null`。

- 可读：是。读回的是写进去的那个对象。
- 可写：是。视图自由时也能写。
- 默认值：`null`，什么都不显示。
- 能写任何 `Drawable`：解码出来的图（[`BitmapDrawable`](../bitmap-drawable.md)）、动图（[`AnimatedImageDrawable`](../animated-image-drawable.md)），以及 [`ColorDrawable`](../color-drawable.md)、[`GradientDrawable`](../gradient-drawable.md) 这些外观。
- [`Bitmap`](../bitmap.md) 不能直接写进来，先包成 `new BitmapDrawable(bitmap)`。
- 同一个 `Drawable` 可以同时写进好几个视图，也可以同时当别的视图的 [`background`](../view/background.md)。
- 视图的宽高是 `'wrapContent'` 时，视图的大小跟着内容走。大小变了时视图派发 [`layoutchange`](../view/layoutchange-event.md)。图上一个像素占多大，见 [`Bitmap`](../bitmap.md) 的 [`density`](../bitmap/density.md)。
- 内容和视图的比例不一样时怎么放进去，由 [`scaleType`](scaletype.md) 决定。
- 之后改这个 `Drawable` 自己的属性（比如 `BitmapDrawable` 的 [`bitmap`](../bitmap-drawable/bitmap.md)），视图上显示的跟着变，不用重新写一次 `drawable`。

### 写错时

不是 `Drawable` 也不是 `null`：抛 `TypeError`，值不变。比如写一个 `Bitmap`，报错是 `drawable: expected a Drawable, got Bitmap`。`undefined` 等于 `null`。

## 示例

```js
const bitmap = await AImageDecoder.decodeBitmap('images/logo.png');
const logo = new ImageView();
logo.drawable = new BitmapDrawable(bitmap);
console.log(logo.drawable instanceof BitmapDrawable);
```

**结果**：控制台输出 `true`。`logo` 放进页面后显示 `assets/images/logo.png`。

```js
const placeholder = new ImageView();
placeholder.layout = { width: 80, height: 80 };
placeholder.drawable = new ColorDrawable('#eeeeee');
```

**效果**：放进页面后是一块 80 × 80 dp 的浅灰色，图片下载好之前可以先这样占位。

## 对应的 Android API

`ImageView.setImageDrawable(Drawable)` 和 `getDrawable()`。Java 的 `setImageBitmap(bitmap)` 写成 `iv.drawable = new BitmapDrawable(bitmap)`。

## 参见

- [`BitmapDrawable`](../bitmap-drawable.md)：显示一张解码好的图
- [`AImageDecoder.decodeDrawable()`](../a-image-decoder/decodedrawable.md)：直接解码成能写进来的 `Drawable`
- [`scaleType`](scaletype.md)：内容怎么放进视图
- [显示图片](../../guides/images.md)
