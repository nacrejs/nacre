---
type: reference
native: android.graphics.BlurMaskFilter
---

# `BlurMaskFilter`

**`BlurMaskFilter`** 对绘制图形的 alpha 蒙版做模糊处理，赋给 [`Paint.maskFilter`](paint.md)。

**继承关系**：[`MaskFilter`](mask-filter.md) → `BlurMaskFilter`

## 构造函数

```js
new BlurMaskFilter(radius, style)
```

- `radius`：模糊半径，单位 px（必须大于 `0`）。
- `style`：模糊样式（`BlurMaskFilterBlur`）：`'normal'`、`'solid'`、`'outer'` 或 `'inner'`。

## 示例

```js
const paint = new Paint(Paint.ANTI_ALIAS_FLAG);
paint.maskFilter = new BlurMaskFilter(4, 'normal');
```

## 对应的 Android API

`android.graphics.BlurMaskFilter`。

## 参见

- [`MaskFilter`](mask-filter.md)
- [`Paint`](paint.md)
