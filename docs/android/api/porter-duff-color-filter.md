---
type: reference
native: android.graphics.PorterDuffColorFilter
---

# `PorterDuffColorFilter`

**`PorterDuffColorFilter`** 使用单个 32 位 ARGB 颜色和 Porter-Duff 混合模式对绘制内容着色，可赋给 [`Paint.colorFilter`](paint.md) 或 [`Drawable.colorFilter`](drawable.md)。

**继承关系**：[`ColorFilter`](color-filter.md) → `PorterDuffColorFilter`

## 构造函数

```js
new PorterDuffColorFilter(color, mode)
```

- `color`：32 位 ARGB 整数颜色（见 [`Color`](color.md)）。
- `mode`：Porter-Duff 模式（`PorterDuffMode`），例如 `'srcIn'`、`'srcAtop'`、`'multiply'`。

## 示例

```js
const cf = new PorterDuffColorFilter(Color.CYAN, 'srcAtop');
paint.colorFilter = cf;
```

## 对应的 Android API

`android.graphics.PorterDuffColorFilter`。

## 参见

- [`ColorFilter`](color-filter.md)
- [`Color`](color.md)
- [`Paint`](paint.md)
- [`Drawable`](drawable.md)
