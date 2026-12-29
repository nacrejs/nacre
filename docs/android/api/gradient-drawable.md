---
type: reference
native: android.graphics.drawable.GradientDrawable
---

# `GradientDrawable`

**`GradientDrawable`** 表示支持纯色或渐变填充、圆角、边框和多种几何形状（矩形、椭圆、线、圆环等）的 [`Drawable`](drawable.md)。长度单位均为原生像素（px）。

**继承关系**：[`Drawable`](drawable.md) → `GradientDrawable`

怎么用它做圆角卡片、边框、渐变和进度环，见指南[设置背景、圆角、边框和阴影](../guides/appearance.md)。

## 构造函数

```js
new GradientDrawable()
new GradientDrawable(orientation, colors)
```

- 无参创建默认矩形 `GradientDrawable`。
- 传入 `orientation`（`GradientDrawableOrientation`）和 `colors`（32 位 ARGB 整数颜色数组）创建渐变。

## 静态属性

对应 Android 原生形状与渐变常量：

| 常量 | 说明 |
| --- | --- |
| `GradientDrawable.RECTANGLE` | 矩形常量 |
| `GradientDrawable.OVAL` | 椭圆常量 |
| `GradientDrawable.LINE` | 线段常量 |
| `GradientDrawable.RING` | 圆环常量 |
| `GradientDrawable.LINEAR_GRADIENT` | 线性渐变常量 |
| `GradientDrawable.RADIAL_GRADIENT` | 径向渐变常量 |
| `GradientDrawable.SWEEP_GRADIENT` | 扫描渐变常量 |

## 实例属性

还继承 [`Drawable`](drawable.md) 的属性，如 `alpha`、`level`、`colorFilter`。

| 属性 | 说明 |
| --- | --- |
| `shape` | 形状（`GradientDrawableShape`）：`'rectangle'`、`'oval'`、`'line'`、`'ring'`、`'arc'` |
| `cornerRadius` | 统一圆角半径，px |
| `gradientType` | 渐变类型（`GradientDrawableGradientType`）：`'linearGradient'`、`'radialGradient'`、`'sweepGradient'` |
| `orientation` | 线性渐变方向（`GradientDrawableOrientation`）：`'topBottom'`、`'trBl'`、`'rightLeft'`、`'brTl'`、`'bottomTop'`、`'blTr'`、`'leftRight'`、`'tlBr'` |
| `gradientCenterX` <small>只读</small> | 渐变中心横坐标比例（`0`–`1`） |
| `gradientCenterY` <small>只读</small> | 渐变中心纵坐标比例（`0`–`1`） |
| `gradientRadius` | 径向渐变半径，px |
| `innerRadius` | 圆环内半径，px |
| `innerRadiusRatio` | 圆环内半径占宽度的比例 |
| `thickness` | 圆环粗细，px |
| `thicknessRatio` | 圆环粗细占宽度的比例 |
| `useLevel` | 是否按 `Drawable.level`（`0..10000`）比例绘制 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `setColor(argb)` | 设置纯色填充（32 位 ARGB 整数） |
| `setColorList(colorStateList)` | 用 [`ColorStateList`](color-state-list.md) 或 `null` 设置填充色 |
| `setColors(colors, offsets?)` | 设置渐变色数组（32 位 ARGB 整数数组）与可选 `0`–`1` 偏移数组（或 `null`） |
| `getColors()` | 返回当前渐变色数组，纯色填充时返回 `null` |
| `setCornerRadius(radius)` | 设置统一圆角半径，px |
| `setCornerRadii(radii)` | 设置 8 个圆角半径值（`[rx0, ry0, rx1, ry1, rx2, ry2, rx3, ry3]`，px） |
| `getCornerRadii()` | 返回 8 元圆角半径数组，未单独设置时返回 `null` |
| `setStroke(width, color)` / `setStroke(width, color, dashWidth?, dashGap?)` | 设置边框宽度（px）、颜色（32 位 ARGB 整数），以及可选虚线长度与间距（px） |
| `setGradientCenter(x, y)` | 设置渐变中心比例（`0`–`1`） |
| `setSize(width, height)` | 设置固有宽高（px） |
| `setPadding(left, top, right, bottom)` | 设置内边距（px） |

## 示例

```js
const grad = new GradientDrawable('leftRight', [Color.RED, Color.BLUE]);
grad.cornerRadius = 16;
grad.setStroke(4, Color.WHITE);
grad.setColors([Color.GREEN, Color.YELLOW], [0.2, 0.8]);

const ring = new GradientDrawable();
ring.shape = 'ring';
ring.useLevel = true;
ring.innerRadiusRatio = 3;
ring.thicknessRatio = 10;
ring.setColor(Color.GREEN);
ring.level = 2500;
```

## 对应的 Android API

`android.graphics.drawable.GradientDrawable`。

## 参见

- [`Drawable`](drawable.md)
- [`ColorDrawable`](color-drawable.md)
- [`Color`](color.md)
- [`ColorStateList`](color-state-list.md)
- [设置背景、圆角、边框和阴影](../guides/appearance.md)
