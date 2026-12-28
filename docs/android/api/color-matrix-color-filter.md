---
type: reference
native: android.graphics.ColorMatrixColorFilter
---

# `ColorMatrixColorFilter`

**`ColorMatrixColorFilter`** 使用 4×5 颜色矩阵变换绘制内容的 RGBA 通道，可赋给 [`Paint.colorFilter`](paint.md) 或 [`Drawable.colorFilter`](drawable.md)。

**继承关系**：[`ColorFilter`](color-filter.md) → `ColorMatrixColorFilter`

## 构造函数

```js
new ColorMatrixColorFilter(matrix)
```

- `matrix`：[`ColorMatrix`](color-matrix.md) 实例或长度为 20 的数字数组（长度不为 20 抛 `TypeError`）。

## 示例

```js
const cm = new ColorMatrix();
cm.setSaturation(0);
paint.colorFilter = new ColorMatrixColorFilter(cm);
```

## 对应的 Android API

`android.graphics.ColorMatrixColorFilter`。

## 参见

- [`ColorMatrix`](color-matrix.md)
- [`ColorFilter`](color-filter.md)
- [`Paint`](paint.md)
- [`Drawable`](drawable.md)
