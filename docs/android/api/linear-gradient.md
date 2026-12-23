---
type: reference
native: android.graphics.LinearGradient
---

# `LinearGradient`

**`LinearGradient`** 生成沿两点连线方向的线性渐变着色器，赋给 [`Paint.shader`](paint.md)。

**继承关系**：[`Shader`](shader.md) → `LinearGradient`

## 构造函数

`new LinearGradient({ x0, y0, x1, y1, colors, tileMode? })`

- `x0`、`y0`、`x1`、`y1`：渐变起点与终点坐标，单位 px。
- `colors`：至少 2 个 CSS 颜色字符串，或者 `{ color, offset }` 停止点数组（`offset` 在 `0`–`1` 之间）。
- `tileMode`：可选，区域外的平铺模式（`'clamp'`、`'repeat'`、`'mirror'`，Android 12 起还支持 `'decal'`），默认 `'clamp'`。

## 对应的 Android API

`android.graphics.LinearGradient`。
