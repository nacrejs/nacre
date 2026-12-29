---
type: reference
native: android.graphics.drawable.ColorDrawable
---

# `ColorDrawable`

**`ColorDrawable`** 表示用一种纯色填满边界范围的 [`Drawable`](drawable.md)。要画圆角、边框或渐变，请使用 [`GradientDrawable`](gradient-drawable.md)。

**继承关系**：[`Drawable`](drawable.md) → `ColorDrawable`

## 构造函数

```js
new ColorDrawable()
new ColorDrawable(color)
```

- 无参创建全透明颜色。
- `color`：32 位 ARGB 整数颜色（见 [`Color`](color.md)）。

## 实例属性

还继承 [`Drawable`](drawable.md) 的属性，如 `alpha`、`colorFilter`。

| 属性 | 说明 |
| --- | --- |
| `color` | 填充颜色（32 位 ARGB 整数） |

## 示例

```js
const cd = new ColorDrawable(Color.BLUE);
cd.color = Color.GREEN;
view.background = cd;
```

## 对应的 Android API

`android.graphics.drawable.ColorDrawable`。

## 参见

- [`Drawable`](drawable.md)
- [`GradientDrawable`](gradient-drawable.md)
- [`Color`](color.md)
- [设置背景、圆角、边框和阴影](../guides/appearance.md)
