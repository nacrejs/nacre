---
type: reference
native: "android.graphics.drawable.GradientDrawable#setStroke"
---

# `GradientDrawable`：`strokeWidth` 属性

**`strokeWidth`** 属性是形状边框的粗细，单位是 [dp](../units.md)。边框沿形状的边画一圈，圆角的形状边框也是圆角的。

## 值

数，dp，0 或更大，可以是小数。

- 可读：是。读回的是写进去的数。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`0`，没有边框。
- 交给系统时按四舍五入换成整数像素，不是 0 的至少 1 像素。写 `0.5` 在 Pixel 6（1 dp 是 2.625 像素）上是 1 像素。
- 边框的颜色是 [`strokeColor`](strokecolor.md)，画成虚线用 [`strokeDashWidth`](strokedashwidth.md) 和 [`strokeDashGap`](strokedashgap.md)。
- [`shape`](shape.md) 是 `'line'` 时，那条线就是用边框画的。

### 写错时

- 不是有限的数：抛 `TypeError`，比如 `strokeWidth: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `strokeWidth: expected a number not less than 0, got -1`。
- 抛了之后值不变。字符串里的数照常转换。

## 示例

```js
const input = new GradientDrawable();
input.color = '#ffffff';
input.cornerRadius = 6;
input.strokeWidth = 1;
input.strokeColor = '#cccccc';
console.log(input.strokeWidth, input.strokeColor);
```

**结果**：控制台输出 `1 #cccccc`。白底、6 dp 圆角、一圈 1 dp 的浅灰色边框，适合做输入框的背景。

## 对应的 Android API

`GradientDrawable.setStroke(int width, int color, float dashWidth, float dashGap)` 的第一个参数。Java 一次设四项，这里拆成 `strokeWidth`、`strokeColor`、`strokeDashWidth`、`strokeDashGap` 四个属性，单独改一项不用把另外三项再写一遍。Java 收像素，这里是 dp。

## 参见

- [`strokeColor`](strokecolor.md)：边框的颜色
- [`strokeDashWidth`](strokedashwidth.md)：画成虚线
