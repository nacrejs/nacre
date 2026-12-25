---
type: reference
native: "android.graphics.drawable.GradientDrawable#setThicknessRatio"
---

# `GradientDrawable`：`thicknessRatio` 属性

**`thicknessRatio`** 属性按 `Drawable` 的宽度算圆环的粗细：粗细是宽度除以这个数。只在 [`thickness`](thickness.md) 是 `null` 时用到，只对圆环（[`shape`](shape.md) 是 `'ring'`）起作用。

## 值

数，大于 0，可以是小数。

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`9`：粗细是宽度的九分之一。

### 写错时

- 不是有限的数：抛 `TypeError`，比如 `thicknessRatio: expected a finite number, got "x"`。
- 0 或负数：抛 `RangeError`，比如 `thicknessRatio: expected a number greater than 0, got -2`。
- 抛了之后值不变。

## 示例

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.thicknessRatio = 20;
ring.color = '#8e8e93';
console.log(ring.thickness, ring.thicknessRatio);
```

**结果**：控制台输出 `null 20`。用作一个 100 dp 宽的视图的背景时，圆环粗 5 dp。

## 对应的 Android API

`GradientDrawable.setThicknessRatio(float)` 和 `getThicknessRatio()`。

## 参见

- [`thickness`](thickness.md)：直接给粗细
- [`innerRadiusRatio`](innerradiusratio.md)
