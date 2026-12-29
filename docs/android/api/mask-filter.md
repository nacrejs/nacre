---
type: reference
native: android.graphics.MaskFilter
---

# `MaskFilter`

**`MaskFilter`** 是遮罩滤镜的抽象基类，赋给 [`Paint.maskFilter`](paint.md) 以在 alpha 通道上应用效果（如模糊）。

不能直接 `new MaskFilter()`，须使用子类 [`BlurMaskFilter`](blur-mask-filter.md)。

**继承关系**：没有父类。

## 构造函数

没有。直接 `new MaskFilter()` 抛 `TypeError`。

## 对应的 Android API

`android.graphics.MaskFilter`。

## 参见

- [`BlurMaskFilter`](blur-mask-filter.md)
- [`Paint`](paint.md)
