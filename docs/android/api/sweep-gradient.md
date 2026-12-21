---
type: reference
native: android.graphics.SweepGradient
---

# `SweepGradient`

**`SweepGradient`** 生成围绕中心点按 360° 扫描分布的角度渐变着色器，赋给 [`Paint.shader`](paint.md)。

**继承关系**：[`Shader`](shader.md) → `SweepGradient`

## 构造函数

`new SweepGradient({ centerX, centerY, colors })`

- `centerX`、`centerY`：扫描中心坐标，单位 px。
- `colors`：至少 2 个 CSS 颜色字符串，或 `{ color, offset }` 停止点数组（`0`–`1` 对应顺时针一圈）。

## 对应的 Android API

`android.graphics.SweepGradient`。
