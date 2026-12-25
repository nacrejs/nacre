---
type: reference
native: "android.graphics.drawable.GradientDrawable#setInnerRadiusRatio"
---

# `GradientDrawable`：`innerRadiusRatio` 属性

**`innerRadiusRatio`** 属性按 `Drawable` 的宽度算圆环内圈的半径：内圈半径是宽度除以这个数。只在 [`innerRadius`](innerradius.md) 是 `null` 时用到，只对圆环（[`shape`](shape.md) 是 `'ring'`）起作用。

## 值

数，大于 0，可以是小数。

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`3`：内圈的半径是宽度的三分之一。

### 写错时

- 不是有限的数：抛 `TypeError`，比如 `innerRadiusRatio: expected a finite number, got "x"`。
- 0 或负数：抛 `RangeError`，比如 `innerRadiusRatio: expected a number greater than 0, got 0`。
- 抛了之后值不变。

## 示例

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.innerRadiusRatio = 4;
ring.thicknessRatio = 12;
ring.color = '#34c759';
console.log(ring.innerRadius, ring.innerRadiusRatio);
```

**结果**：控制台输出 `null 4`。用作一个 96 dp 宽的视图的背景时，内圈半径是 24 dp，圆环粗 8 dp。

## 对应的 Android API

`GradientDrawable.setInnerRadiusRatio(float)` 和 `getInnerRadiusRatio()`。

## 参见

- [`innerRadius`](innerradius.md)：直接给内圈半径
- [`thicknessRatio`](thicknessratio.md)
