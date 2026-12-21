---
type: reference
native: android.graphics.RadialGradient
---

# `RadialGradient`

**`RadialGradient`** 生成以中心点向外辐射的径向渐变着色器，赋给 [`Paint.shader`](paint.md)。

**继承关系**：[`Shader`](shader.md) → `RadialGradient`

## 构造函数

`new RadialGradient({ centerX, centerY, radius, colors, tileMode? })`

- `centerX`、`centerY`：渐变圆心坐标，单位 px。
- `radius`：渐变半径，单位 px，必须大于 `0`（否则抛 `RangeError`）。
- `colors`：至少 2 个 CSS 颜色字符串，或 `{ color, offset }` 停止点数组。
- `tileMode`：可选平铺模式，默认 `'clamp'`。

## 对应的 Android API

`android.graphics.RadialGradient`。
