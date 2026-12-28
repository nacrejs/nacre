---
type: reference
native: android.graphics.SweepGradient
---

# `SweepGradient`

**`SweepGradient`** 生成围绕中心点按 360° 扫描分布的角度渐变着色器，赋给 [`Paint.shader`](paint.md)。

**继承关系**：[`Shader`](shader.md) → `SweepGradient`

## 构造函数

```js
new SweepGradient(cx, cy, color0, color1)
new SweepGradient(cx, cy, colors, positions)
```

- `cx`、`cy`：扫描中心坐标，单位 px。
- `color0`、`color1`：起止 32 位 ARGB 整数颜色。
- `colors`：32 位 ARGB 整数颜色数组（至少 2 个）。
- `positions`：与 `colors` 等长的 `0`–`1` 停止点数组（对应顺时针一圈），或 `null` 表示均匀分布。

## 示例

```js
const sg = new SweepGradient(50, 50, Color.RED, Color.GREEN);
```

## 对应的 Android API

`android.graphics.SweepGradient`。

## 参见

- [`Shader`](shader.md)
- [`Paint`](paint.md)
- [`Color`](color.md)
