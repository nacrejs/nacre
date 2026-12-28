---
type: reference
native: android.graphics.drawable.Drawable
---

# `Drawable`

**`Drawable`** 是可绘制对象的抽象基类，可赋给 [`View.background`](view.md)、[`View.foreground`](view.md)、[`ImageView.drawable`](image-view.md)（或 `setImageDrawable()`），也可以通过 `setBounds()` 和 `draw(canvas)` 直接画到 [`Canvas`](canvas.md) 上。尺寸和坐标单位为像素（px）。

**继承关系**：没有父类。

子类：[`ColorDrawable`](color-drawable.md)、[`GradientDrawable`](gradient-drawable.md)、[`BitmapDrawable`](bitmap-drawable.md)、[`AnimatedImageDrawable`](animated-image-drawable.md)。

怎么组合使用它们做卡片、圆角、边框和渐变，见指南[设置背景、圆角、边框和阴影](../guides/appearance.md)。

## 构造函数

没有。`new Drawable()` 抛 `TypeError`，须实例化具体子类。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `alpha` | 整体透明度，整数 `0..255` |
| `level` | 级别，整数 `0..10000`（超范围抛 `RangeError`）；配合 [`GradientDrawable.useLevel`](gradient-drawable.md) 按比例绘制 |
| `colorFilter` | [`ColorFilter`](color-filter.md) 或 `null` |
| `intrinsicWidth` <small>只读</small> | 固有宽度（px），无固有尺寸时为 `-1` |
| `intrinsicHeight` <small>只读</small> | 固有高度（px），无固有尺寸时为 `-1` |
| `minimumWidth` <small>只读</small> | 建议最小宽度（px） |
| `minimumHeight` <small>只读</small> | 建议最小高度（px） |
| `isStateful` <small>只读</small> | 是否根据视图状态改变外观 |
| `isVisible` <small>只读</small> | 当前是否可见 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `setBounds(left, top, right, bottom)` / `setBounds(bounds)` | 设置绘制边界矩形（px，可传 4 个整数或 [`Rect`](rect.md)） |
| `copyBounds()` | 返回当前绘制边界的 [`Rect`](rect.md) 副本 |
| `draw(canvas)` | 绘制到指定 [`Canvas`](canvas.md) |
| `setLevel(level)` | 设置 `0..10000` 级别（超范围抛 `RangeError`），返回是否引起重绘 |
| `setTint(tintColor)` | 设置 32 位 ARGB 整数着色 |
| `setTintList(tint)` | 设置 [`ColorStateList`](color-state-list.md) 或 `null` |
| `setTintMode(tintMode)` | 设置 `PorterDuffMode` 着色混合模式或 `null` |
| `setColorFilter(filter)` | 设置 [`ColorFilter`](color-filter.md) 或 `null` |
| `clearColorFilter()` | 清除颜色滤镜 |
| `invalidateSelf()` | 请求使用该 `Drawable` 的视图重绘 |
| `mutate()` | 返回可变副本以停止与其他实例共享内部状态 |

## 示例

```js
const d = new ColorDrawable(Color.BLUE);
d.alpha = 128;
d.setBounds(0, 0, 100, 100);
```

## 对应的 Android API

`android.graphics.drawable.Drawable`。

## 参见

- [`ColorDrawable`](color-drawable.md)
- [`GradientDrawable`](gradient-drawable.md)
- [`BitmapDrawable`](bitmap-drawable.md)
- [`AnimatedImageDrawable`](animated-image-drawable.md)
- [`ColorFilter`](color-filter.md)
- [`ColorStateList`](color-state-list.md)
