---
type: reference
native: android.graphics.LinearGradient
---

# `LinearGradient`

**`LinearGradient`** 生成沿两点连线方向的线性渐变着色器，赋给 [`Paint.shader`](paint.md)。

**继承关系**：[`Shader`](shader.md) → `LinearGradient`

## 构造函数

```js
new LinearGradient(x0, y0, x1, y1, color0, color1, tile)
new LinearGradient(x0, y0, x1, y1, colors, positions, tile)
```

- `x0`、`y0`、`x1`、`y1`：渐变起点与终点坐标，单位 px。
- `color0`、`color1`：起点和终点的 32 位 ARGB 整数颜色（见 [`Color`](color.md)）。
- `colors`：32 位 ARGB 整数颜色数组（至少 2 个）。
- `positions`：与 `colors` 等长的 `0`–`1` 停止点数组，或 `null` 表示均匀分布。
- `tile`：区域外平铺模式（`ShaderTileMode`）：`'clamp'`、`'repeat'`、`'mirror'`，Android 12 起还支持 `'decal'`。

## 示例

```js
const lg = new LinearGradient(0, 0, 100, 100, [Color.RED, Color.BLUE], null, 'clamp');
const paint = new Paint(Paint.ANTI_ALIAS_FLAG);
paint.shader = lg;
```

## 对应的 Android API

`android.graphics.LinearGradient`。

## 参见

- [`Shader`](shader.md)
- [`Paint`](paint.md)
- [`Color`](color.md)
