---
type: reference
native: android.graphics.RadialGradient
---

# `RadialGradient`

**`RadialGradient`** 生成以圆心向外辐射的径向渐变着色器，赋给 [`Paint.shader`](paint.md)。

**继承关系**：[`Shader`](shader.md) → `RadialGradient`

## 构造函数

```js
new RadialGradient(centerX, centerY, radius, centerColor, edgeColor, tile)
new RadialGradient(centerX, centerY, radius, colors, stops, tile)
```

- `centerX`、`centerY`：渐变圆心坐标，单位 px。
- `radius`：渐变半径，单位 px（必须大于 `0`）。
- `centerColor`、`edgeColor`：中心和边缘的 32 位 ARGB 整数颜色。
- `colors`：32 位 ARGB 整数颜色数组（至少 2 个）。
- `stops`：与 `colors` 等长的 `0`–`1` 停止点数组，或 `null` 表示均匀分布。
- `tile`：区域外平铺模式（`ShaderTileMode`）：`'clamp'`、`'repeat'`、`'mirror'`，Android 12 起还支持 `'decal'`。

## 示例

```js
const rg = new RadialGradient(50, 50, 50, Color.WHITE, Color.BLACK, 'mirror');
```

## 对应的 Android API

`android.graphics.RadialGradient`。

## 参见

- [`Shader`](shader.md)
- [`Paint`](paint.md)
- [`Color`](color.md)
