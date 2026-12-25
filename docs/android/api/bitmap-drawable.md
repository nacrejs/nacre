---
type: reference
native: android.graphics.drawable.BitmapDrawable
status: partial
---

# `BitmapDrawable`

**`BitmapDrawable`** 表示画一张 [`Bitmap`](bitmap.md) 的 [`Drawable`](drawable.md)。把它写进 [`ImageView`](image-view.md) 的 [`drawable`](image-view/drawable.md)，或者任何视图的 [`background`](view/background.md)、`foreground`，那张图就画在视图上。

图在屏幕上本来有多大，由 `Bitmap` 的 [`density`](bitmap/density.md) 和显示它的页面的屏幕密度一起决定：`density` 是 160 时图上一个像素是 1 dp，是 `null` 时一个像素是屏幕上一个像素。用户改了系统的显示大小之后，运行时按新的密度重新算，代码不需要处理。

`BitmapDrawable` 的属性全部是状态：写进去的值原样读回，在哪个视图上用都一样。同一个 `BitmapDrawable` 可以同时写进好几个视图；之后改它的属性，每个视图上显示的都跟着变。它不是视图，不分自由和挂上。

**继承关系**：`EventTarget` → [`Drawable`](drawable.md) → `BitmapDrawable`

怎么读图片文件并显示，见指南[显示图片](../guides/images.md)。

## 构造函数

[`BitmapDrawable()`](bitmap-drawable/constructor.md)

用一个 `Bitmap` 创建 `BitmapDrawable`。[`AImageDecoder.decodeDrawable()`](a-image-decoder/decodedrawable.md) 对静态图也返回一个 `BitmapDrawable`。

## 实例属性

还继承 [`Drawable`](drawable.md) 的 [`alpha`](drawable/alpha.md)（不透明度，0 到 1）和 [`colorFilter`](drawable/colorfilter.md)（用一种颜色上色）。

| 属性 | 说明 |
| --- | --- |
| [`bitmap`](bitmap-drawable/bitmap.md) | 画的那张图 |
| [`gravity`](bitmap-drawable/gravity.md) | 图拉伸铺满，还是按本来的大小贴边、居中 |
| [`tileModeX`](bitmap-drawable/tilemodex.md) | 横向是否平铺、怎么平铺 |
| [`tileModeY`](bitmap-drawable/tilemodey.md) | 纵向是否平铺、怎么平铺 |
| [`isFilterBitmap`](bitmap-drawable/isfilterbitmap.md) | 缩放时是否插值 |
| [`isAntiAlias`](bitmap-drawable/isantialias.md) | 旋转、斜着画时边缘是否平滑 |
| [`isAutoMirrored`](bitmap-drawable/isautomirrored.md) | 视图从右往左排时是否左右翻过来画 |

## 实例方法

`BitmapDrawable` 没有自己的方法。

## 事件

`BitmapDrawable` 不派发事件。

## 示例

### 显示项目里的一张图

```js
application.addEventListener('activitycreate', async (e) => {
  const logo = new ImageView();
  logo.layout = { width: 96, height: 96 };
  e.activity.contentView = logo;

  // 文件在项目的 assets/images/logo.png
  const bitmap = await AImageDecoder.decodeBitmap('images/logo.png');
  logo.drawable = new BitmapDrawable(bitmap);
});
```

**效果**：解码完成后，页面上 96 × 96 dp 的视图里显示 `logo.png`，保持宽高比缩放到正好放进视图。

### 平铺成背景

```js
const tile = await AImageDecoder.decodeBitmap('images/pattern.png');
tile.density = 160;
const pattern = new BitmapDrawable(tile);
pattern.tileModeX = 'repeat';
pattern.tileModeY = 'repeat';

const panel = new LinearLayout();
panel.background = pattern;
```

**效果**：`panel` 放进页面后，`pattern.png` 按每个像素 1 dp 的大小铺满整个背景。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new BitmapDrawable(getResources(), bitmap)` | `new BitmapDrawable(bitmap)` |
| `d.setBitmap(bitmap)`（Android 12 起）/ `getBitmap()` | `d.bitmap = bitmap` / `d.bitmap` |
| `d.setTileModeX(Shader.TileMode.REPEAT)` | `d.tileModeX = 'repeat'` |
| `d.setTileModeXY(Shader.TileMode.REPEAT, Shader.TileMode.REPEAT)` | `d.tileModeX = 'repeat'; d.tileModeY = 'repeat'` |
| `d.setFilterBitmap(false)` / `isFilterBitmap()` | `d.isFilterBitmap = false` / `d.isFilterBitmap` |
| `d.setGravity(Gravity.CENTER)` | `d.gravity = ['centerHorizontal', 'centerVertical']` |
| `d.setAntiAlias(true)` / `hasAntiAlias()` | `d.isAntiAlias = true` / `d.isAntiAlias` |
| `d.setAutoMirrored(true)` | `d.isAutoMirrored = true` |
| `d.setAlpha(128)` | `d.alpha = 0.5` |

JS 里不传 `Resources`。图按显示它的页面的密度缩放。

## 参见

- [`Bitmap`](bitmap.md)：画的那张图，`density` 决定它本来多大
- [`ImageView`](image-view.md)：显示它
- [`Drawable`](drawable.md)：所有 `Drawable` 共有的 `alpha`
- [设置背景、圆角、边框和阴影](../guides/appearance.md)：别的背景写法
- [显示图片](../guides/images.md)
