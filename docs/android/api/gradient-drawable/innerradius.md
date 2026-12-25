---
type: reference
native: "android.graphics.drawable.GradientDrawable#setInnerRadius"
---

# `GradientDrawable`：`innerRadius` 属性

**`innerRadius`** 属性是圆环内圈的半径，单位是 [dp](../units.md)：圆环中间空出来的那个圆有多大。只对圆环（[`shape`](shape.md) 是 `'ring'`）起作用。

## 值

数，dp，0 或更大，可以是小数；或者 `null`。

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`null`：内圈的半径按 [`innerRadiusRatio`](innerradiusratio.md) 算，是 `Drawable` 宽度的几分之一。
- 交给系统时按四舍五入换成整数像素，不是 0 的至少 1 像素。

### 写错时

- 不是有限的数：抛 `TypeError`，比如 `innerRadius: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `innerRadius: expected a number not less than 0, got -1`。
- 抛了之后值不变。`undefined` 得到 `null`。

## 示例

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.innerRadius = 20;
ring.thickness = 4;
ring.color = '#3366cc';
console.log(ring.innerRadius, ring.thickness);
```

**结果**：控制台输出 `20 4`。一个内圈半径 20 dp、4 dp 粗的蓝色圆环。

## 对应的 Android API

`GradientDrawable.setInnerRadius(int)` 和 `getInnerRadius()`。Java 收像素、用 −1 表示「按比例算」；这里是 dp，用 `null`。

## 参见

- [`innerRadiusRatio`](innerradiusratio.md)：按宽度的比例算内圈
- [`thickness`](thickness.md)：圆环的粗细
