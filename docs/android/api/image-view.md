---
type: reference
native: android.widget.ImageView
---

# `ImageView`

**`ImageView`** 表示在屏幕上显示图片或任意 [`Drawable`](drawable.md) 的视图。尺寸属性单位为原生像素（px）。

**继承关系**：[`EventTarget`](event-target.md) → [`View`](view.md) → `ImageView`

怎么解码图片文件并放进 `ImageView`，见指南[显示图片](../guides/images.md)。

## 构造函数

```js
new ImageView(activity)
```

- `activity`：[`Activity`](activity.md) 实例。

## 实例属性

还继承 [`View`](view.md) 的属性，例如 `layoutParams`、`background`、`alpha`。

| 属性 | 说明 |
| --- | --- |
| `drawable` | 当前显示的 [`Drawable`](drawable.md) 或 `null` |
| `scaleType` | 缩放与对齐模式（`ImageViewScaleType`）：`'center'`、`'centerCrop'`、`'centerInside'`、`'fitCenter'`（默认）、`'fitEnd'`、`'fitStart'`、`'fitXy'`、`'matrix'` |
| `adjustViewBounds` | 是否按图片宽高比调整视图边界（注意：在 Android 原生实现里，把 `adjustViewBounds` 设为 `true` 会把 `scaleType` 重置为 `'fitCenter'`，若两者都要改请先设 `adjustViewBounds` 再设 `scaleType`） |
| `maxWidth` | 启用 `adjustViewBounds` 时的最大宽度，px |
| `maxHeight` | 启用 `adjustViewBounds` 时的最大高度，px |
| `cropToPadding` | 是否将绘制裁在内边距范围内，默认 `false` |
| `imageAlpha` | 图片自身透明度，整数 `0..255` |
| `imageTintList` | 图片着色 [`ColorStateList`](color-state-list.md) 或 `null` |

## 实例方法

还继承 [`View`](view.md) 的方法。

| 方法 | 说明 |
| --- | --- |
| `setImageBitmap(bitmap)` | 显示 [`Bitmap`](bitmap.md)（传 `null` 清空） |
| `setImageDrawable(drawable)` | 显示 [`Drawable`](drawable.md)（传 `null` 清空） |

## 示例

```js
const img = new ImageView(activity);
img.adjustViewBounds = true;
img.scaleType = 'centerCrop';
img.imageAlpha = 200;
img.imageTintList = ColorStateList.valueOf(Color.CYAN);
img.setImageBitmap(bitmap);
```

## 对应的 Android API

`android.widget.ImageView`。

## 参见

- [`View`](view.md)
- [`Drawable`](drawable.md)
- [`Bitmap`](bitmap.md)
- [`AImageDecoder`](a-image-decoder.md)
- [`ColorStateList`](color-state-list.md)
- [显示图片](../guides/images.md)
