---
type: reference
native: android.graphics.BitmapShader
---

# `BitmapShader`

**`BitmapShader`** 把一张 [`Bitmap`](bitmap.md) 当作着色器图案平铺填充或描边几何图形，赋给 [`Paint.shader`](paint.md)。

**继承关系**：[`Shader`](shader.md) → `BitmapShader`

## 构造函数

`new BitmapShader(bitmap, options?)`

- `bitmap`：未回收的 [`Bitmap`](bitmap.md)；传已回收位图抛 `InvalidStateError`。
- `options.tileModeX` / `options.tileModeY`：横纵向平铺方式，默认 `'clamp'`。

## 对应的 Android API

`android.graphics.BitmapShader`。
