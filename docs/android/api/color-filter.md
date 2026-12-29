---
type: reference
native: android.graphics.ColorFilter
---

# `ColorFilter`

**`ColorFilter`** 是颜色滤镜的抽象基类，可赋给 [`Paint.colorFilter`](paint.md) 或 [`Drawable.colorFilter`](drawable.md)（以及 `Drawable.setColorFilter()`），用于调整绘制结果的 RGBA 颜色。

不能直接 `new ColorFilter()`，须使用具体子类：

| 子类 | 说明 |
| --- | --- |
| [`PorterDuffColorFilter`](porter-duff-color-filter.md) | 用指定纯色与 Porter-Duff 模式着色 |
| [`ColorMatrixColorFilter`](color-matrix-color-filter.md) | 用 4×5 颜色矩阵变换 RGBA 通道 |

**继承关系**：没有父类。

## 构造函数

没有。直接 `new ColorFilter()` 抛 `TypeError`。

## 对应的 Android API

`android.graphics.ColorFilter`。

## 参见

- [`Paint`](paint.md)
- [`Drawable`](drawable.md)
