---
type: reference
native: android.widget.ImageView
status: partial
---

# `ImageView`

**`ImageView`** 表示屏幕上显示一张图的视图。显示的内容是一个 [`Drawable`](drawable.md)：解码出来的图包在 [`BitmapDrawable`](bitmap-drawable.md) 里，动图是 [`AnimatedImageDrawable`](animated-image-drawable.md)，纯色、渐变这类外观也可以。

`ImageView` 不读文件，也不解码。图片文件先用 [`AImageDecoder`](a-image-decoder.md) 解码，再写进 [`drawable`](image-view/drawable.md)。图和视图的宽高比不一样时怎么放进去，由 [`scaleType`](image-view/scaletype.md) 决定。

`ImageView` 自己的属性全部是[状态](native-classes.md#四类成员)：视图自由时就能写，写进去的值原样读回。它没有自己的页面值、方法和事件。长度的单位是 [dp](units.md)。

**继承关系**：`EventTarget` → [`View`](view.md) → `ImageView`

怎么读图片文件、让图片铺满或放进视图、播放动图，见指南[显示图片](../guides/images.md)。

## 构造函数

[`ImageView()`](image-view/constructor.md)

创建一个自由的 `ImageView`，什么都不显示。

## 实例属性

还继承 [`View`](view.md) 的属性。`ImageView` 常用的继承属性是 [`layout`](view/layout.md)（定宽高）、`paddingTop` 等四个内边距、[`background`](view/background.md)、[`alpha`](view/alpha.md)。

显示什么：

| 属性 | 说明 |
| --- | --- |
| [`drawable`](image-view/drawable.md) | 显示的内容，任何 `Drawable` |

怎么放进视图：

| 属性 | 说明 |
| --- | --- |
| [`scaleType`](image-view/scaletype.md) | 图和视图比例不一样时怎么缩放、对齐 |
| [`adjustViewBounds`](image-view/adjustviewbounds.md) | 视图的大小是否按图的宽高比调整 |
| [`maxWidth`](image-view/maxwidth.md) | 按图的比例调整大小时，宽最多多少 dp |
| [`maxHeight`](image-view/maxheight.md) | 按图的比例调整大小时，高最多多少 dp |
| [`cropToPadding`](image-view/croptopadding.md) | 图是否只画在内边距以内 |

颜色和透明度：

| 属性 | 说明 |
| --- | --- |
| [`imageAlpha`](image-view/imagealpha.md) | 图的不透明度，0 到 1 |
| [`colorFilter`](image-view/colorfilter.md) | 用一种颜色给图上色 |

按基线和文字对齐：

| 属性 | 说明 |
| --- | --- |
| [`baseline`](image-view/baseline.md) | 图的基线到顶边多少 dp，`null` 是没有基线 |
| [`baselineAlignBottom`](image-view/baselinealignbottom.md) | 把底边当成基线 |

## 实例方法

`ImageView` 没有自己的方法。继承 [`View`](view.md) 的方法，比如 [`measure()`](view/measure.md)、[`animate()`](view/animate.md)。

## 事件

`ImageView` 没有自己的事件。常用的是继承自 [`View`](view.md) 的这几个：

| 事件 | 什么时候派发 |
| --- | --- |
| [`click`](view/click-event.md) | 用户点了这张图 |
| [`layoutchange`](view/layoutchange-event.md) | 位置或大小变了，比如换了一张大小不同的图之后 |

## 视图的大小和图的大小

`ImageView` 的宽高是 `'wrapContent'` 时，视图的大小由图决定，图上一个像素占多大由 [`Bitmap`](bitmap.md) 的 [`density`](bitmap/density.md) 决定：

- `density` 是 `null`（[`AImageDecoder.decodeBitmap()`](a-image-decoder/decodebitmap.md) 解出来的图是这样）：图上一个像素是屏幕上一个像素。在 Pixel 6 上 1 dp 是 2.625 个像素，40 像素宽的图排出来是 15.24 dp。
- `density` 是 160：图上一个像素是 1 dp。

宽高写成固定的 dp 时，视图的大小和图无关，图按 `scaleType` 放进视图。

## 示例

### 显示项目里的一张图

从空白 App 开始，在页面顶上显示 `assets/images/cover.jpg`，撑满宽度、高 200 dp。

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';

  const cover = new ImageView();
  cover.layout = { width: 'matchParent', height: 200 };
  cover.scaleType = 'centerCrop';
  root.addView(cover);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
  });

  // 文件在项目的 assets/images/cover.jpg
  const bitmap = await AImageDecoder.decodeBitmap('images/cover.jpg');
  cover.drawable = new BitmapDrawable(bitmap);
});
```

**效果**

- 页面一出来，状态栏下面是一块 200 dp 高的空白。
- 解码完成后图出现在这块地方，保持宽高比放大到铺满，多出的部分裁掉。

### 给图标上色

```js
const icon = new ImageView();
icon.layout = { width: 24, height: 24 };
icon.colorFilter = { color: '#3366cc' };
console.log(icon.colorFilter?.mode);
```

**结果**：控制台输出 `srcAtop`。`icon` 放进页面、显示一个图标之后，图标不透明的部分画成蓝色。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new ImageView(context)` | `new ImageView()` |
| `iv.setImageDrawable(d)` / `getDrawable()` | `iv.drawable = d` / `iv.drawable` |
| `iv.setImageBitmap(bitmap)` | `iv.drawable = new BitmapDrawable(bitmap)` |
| `iv.setScaleType(ImageView.ScaleType.CENTER_CROP)` | `iv.scaleType = 'centerCrop'` |
| `iv.setAdjustViewBounds(true)` | `iv.adjustViewBounds = true` |
| `iv.setMaxWidth(px)` | `iv.maxWidth = 120`（dp） |
| `iv.setImageAlpha(128)` | `iv.imageAlpha = 0.5` |
| `iv.setColorFilter(Color.BLUE)` | `iv.colorFilter = { color: '#0000ff' }` |
| `iv.setColorFilter(color, PorterDuff.Mode.MULTIPLY)` | `iv.colorFilter = { color, mode: 'multiply' }` |
| `iv.clearColorFilter()` | `iv.colorFilter = null` |
| `iv.setBaseline(px)` / `iv.setBaseline(-1)` | `iv.baseline = 8`（dp） / `iv.baseline = null` |
| `iv.setBaselineAlignBottom(true)` | `iv.baselineAlignBottom = true` |

## 参见

- [显示图片](../guides/images.md)：读图片文件、缩放、动图、从网络下载的图
- [`AImageDecoder`](a-image-decoder.md)：把图片文件解码成 `Bitmap` 或 `Drawable`
- [`BitmapDrawable`](bitmap-drawable.md)：把 `Bitmap` 包成能显示的 `Drawable`
- [`AnimatedImageDrawable`](animated-image-drawable.md)：动图
- [`View`](view.md)：宽高、内边距、点击事件
