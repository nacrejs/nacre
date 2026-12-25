---
type: reference
native: "android.graphics.drawable.GradientDrawable#setGradientRadius"
---

# `GradientDrawable`：`gradientRadius` 属性

**`gradientRadius`** 属性是放射渐变的半径，单位是 [dp](../units.md)：颜色从中心走到这个距离时到达最后一个颜色。

## 值

数，dp，0 或更大，可以是小数；或者 `null`。

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`null`，没设。没设时交给系统的半径是 0.5 像素，所以用放射渐变时要写它。
- 只对放射渐变（[`gradientType`](gradienttype.md) 是 `'radialGradient'`）起作用。

### 写错时

- 不是有限的数：抛 `TypeError`，比如 `gradientRadius: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `gradientRadius: expected a number not less than 0, got -1`。
- 抛了之后值不变。`undefined` 得到 `null`。

## 示例

```js
const glow = new GradientDrawable();
glow.shape = 'oval';
glow.colors = ['#ffffff', '#ffffff00'];
glow.gradientType = 'radialGradient';
glow.gradientRadius = 50;
console.log(glow.gradientRadius);
```

**结果**：控制台输出 `50`。用作一个 100 dp 见方的视图的背景时，中间是白色，向外 50 dp 渐渐变透明。

## 对应的 Android API

`GradientDrawable.setGradientRadius(float)` 和 `getGradientRadius()`。Java 收像素，这里是 dp；没设时 Java 读出 0，这里读出 `null`。

## 参见

- [`gradientType`](gradienttype.md)
- [`gradientCenterX`](gradientcenterx.md)、[`gradientCenterY`](gradientcentery.md)：中心在哪
