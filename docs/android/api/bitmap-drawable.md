---
type: reference
native: android.graphics.drawable.BitmapDrawable
---

# `BitmapDrawable`

**`BitmapDrawable`** 表示绘制一张 [`Bitmap`](bitmap.md) 的 [`Drawable`](drawable.md)，可写进 [`ImageView.drawable`](image-view.md)（或 `setImageDrawable()`），或用作任意视图的 [`View.background`](view.md) / `foreground`。

**继承关系**：[`Drawable`](drawable.md) → `BitmapDrawable`

怎么解码并显示图片，见指南[显示图片](../guides/images.md)。

## 构造函数

```js
new BitmapDrawable(activity, bitmap)
```

- `activity`：[`Activity`](activity.md) 实例。
- `bitmap`：[`Bitmap`](bitmap.md) 实例。

[`AImageDecoder.decodeDrawable()`](a-image-decoder.md) 对静态图也会返回 `BitmapDrawable`。

## 实例属性

还继承 [`Drawable`](drawable.md) 的属性，如 `alpha`、`colorFilter`。

| 属性 | 说明 |
| --- | --- |
| `bitmap` | 要绘制的 [`Bitmap`](bitmap.md) 或 `null` |
| `gravity` | 定位标志位（由 `Gravity` 常量组合），决定图不拉伸时贴边或居中位置 |
| `tileModeX` | 横向平铺模式（`ShaderTileMode`）：`'clamp'`、`'repeat'`、`'mirror'`，Android 12 起还支持 `'decal'` |
| `tileModeY` | 纵向平铺模式（`ShaderTileMode`） |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `hasAntiAlias()` / `setAntiAlias(aa)` | 读取或设置边缘抗锯齿 |
| `isFilterBitmap()` / `setFilterBitmap(filter)` | 读取或设置缩放时是否双线性过滤 |

## 示例

```js
const bmp = await AImageDecoder.decodeBitmap('images/halves.png');
const bd = new BitmapDrawable(activity, bmp);
imageView.setImageDrawable(bd);
```

## 对应的 Android API

`android.graphics.drawable.BitmapDrawable`。

## 参见

- [`Bitmap`](bitmap.md)
- [`Drawable`](drawable.md)
- [`ImageView`](image-view.md)
- [`AImageDecoder`](a-image-decoder.md)
- [显示图片](../guides/images.md)
