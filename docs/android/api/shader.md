---
type: reference
native: android.graphics.Shader
---

# `Shader`

**`Shader`** 是画笔着色器的抽象基类，交给 [`Paint.shader`](paint.md) 用来实现渐变或位图纹理填充与描边。

不能直接 `new Shader()` 或在 JS 中直接继承它，须使用下列具体子类：

| 子类 | 说明 |
| --- | --- |
| [`LinearGradient`](linear-gradient.md) | 两点之间的线性渐变 |
| [`RadialGradient`](radial-gradient.md) | 从中心向外扩散的径向渐变 |
| [`SweepGradient`](sweep-gradient.md) | 围绕中心顺时针旋转的扫描渐变 |
| [`BitmapShader`](bitmap-shader.md) | 采样自 `Bitmap` 的平铺纹理 |

**继承关系**：没有父类。

## 构造函数

没有。直接 `new Shader()` 抛 `TypeError`。

## 对应的 Android API

`android.graphics.Shader`。
