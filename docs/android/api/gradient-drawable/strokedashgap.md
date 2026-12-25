---
type: reference
native: "android.graphics.drawable.GradientDrawable#setStroke"
---

# `GradientDrawable`：`strokeDashGap` 属性

**`strokeDashGap`** 属性是虚线边框里段与段之间的空隙，单位是 [dp](../units.md)。每一段的长度是 [`strokeDashWidth`](strokedashwidth.md)。

## 值

数，dp，0 或更大，可以是小数。

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`0`。
- `strokeDashWidth` 是 0 时边框是实线，这个值不起作用。

### 写错时

- 不是有限的数：抛 `TypeError`，比如 `strokeDashGap: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `strokeDashGap: expected a number not less than 0, got -1`。
- 抛了之后值不变。

## 示例

```js
const dotted = new GradientDrawable();
dotted.strokeWidth = 2;
dotted.strokeColor = '#ff9500';
dotted.strokeDashWidth = 2;
dotted.strokeDashGap = 3;
console.log(dotted.strokeDashGap);
```

**结果**：控制台输出 `3`。边框是一个个 2 dp 的橙色短段，隔 3 dp 一个，看起来像点线。

## 对应的 Android API

`GradientDrawable.setStroke(int width, int color, float dashWidth, float dashGap)` 的第四个参数。Java 收像素，这里是 dp。

## 参见

- [`strokeDashWidth`](strokedashwidth.md)：每一段的长度
