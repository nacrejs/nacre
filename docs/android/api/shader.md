---
type: reference
native: android.graphics.Shader
---

# `Shader`

**`Shader`** 是画笔着色器的抽象基类，交给 [`Paint.shader`](paint.md) 用来实现渐变、位图纹理或组合着色器填充与描边。

不能直接 `new Shader()`，须使用下列具体子类：

| 子类 | 说明 |
| --- | --- |
| [`LinearGradient`](linear-gradient.md) | 两点之间的线性渐变 |
| [`RadialGradient`](radial-gradient.md) | 从中心向外扩散的径向渐变 |
| [`SweepGradient`](sweep-gradient.md) | 围绕中心顺时针旋转的扫描渐变 |
| [`BitmapShader`](bitmap-shader.md) | 采样自 `Bitmap` 的平铺纹理 |
| [`ComposeShader`](compose-shader.md) | 用 Porter-Duff 混合模式组合两个 `Shader` |

**继承关系**：没有父类。

## 构造函数

没有。直接 `new Shader()` 抛 `TypeError`。

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `getLocalMatrix(localM)` | 将本地变换矩阵写入 [`Matrix`](matrix.md) `localM`；若未设置本地矩阵返回 `false` |
| `setLocalMatrix(localM)` | 设置本地变换 [`Matrix`](matrix.md)，传 `null` 清除 |

## 对应的 Android API

`android.graphics.Shader`。

## 参见

- [`Paint`](paint.md)
- [`Matrix`](matrix.md)
