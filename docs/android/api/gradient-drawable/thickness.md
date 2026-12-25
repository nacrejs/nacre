---
type: reference
native: "android.graphics.drawable.GradientDrawable#setThickness"
---

# `GradientDrawable`：`thickness` 属性

**`thickness`** 属性是圆环的粗细，单位是 [dp](../units.md)：从内圈到外圈的距离。只对圆环（[`shape`](shape.md) 是 `'ring'`）起作用。

## 值

数，dp，0 或更大，可以是小数；或者 `null`。

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`null`：粗细按 [`thicknessRatio`](thicknessratio.md) 算，是 `Drawable` 宽度的几分之一。
- 交给系统时按四舍五入换成整数像素，不是 0 的至少 1 像素。

### 写错时

- 不是有限的数：抛 `TypeError`，比如 `thickness: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `thickness: expected a number not less than 0, got -1`。
- 抛了之后值不变。`undefined` 得到 `null`。

## 示例

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.innerRadius = 30;
ring.thickness = 6;
ring.colors = ['#ff2d55', '#ff9500'];
ring.gradientType = 'sweepGradient';
console.log(ring.thickness);
```

**结果**：控制台输出 `6`。一个 6 dp 粗的圆环，颜色绕着中心从红色转到橙色。

## 对应的 Android API

`GradientDrawable.setThickness(int)` 和 `getThickness()`。Java 收像素、用 −1 表示「按比例算」；这里是 dp，用 `null`。

## 参见

- [`thicknessRatio`](thicknessratio.md)：按宽度的比例算粗细
- [`innerRadius`](innerradius.md)：内圈的半径
