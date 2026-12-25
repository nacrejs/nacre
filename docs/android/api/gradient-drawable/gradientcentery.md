---
type: reference
native: "android.graphics.drawable.GradientDrawable#setGradientCenter"
---

# `GradientDrawable`：`gradientCenterY` 属性

**`gradientCenterY`** 属性是渐变中心的纵坐标，用 `Drawable` 高度的比例表示：0 是上边，0.5 是正中，1 是下边。放射渐变从这个中心向外变化，扫描渐变绕着它转。

## 值

数，比例，可以是小数，也可以在 0 到 1 外面（中心在形状外面）。

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`0.5`。
- 横坐标是 [`gradientCenterX`](gradientcenterx.md)。

### 写错时

不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `gradientCenterY: expected a finite number, got "x"`，值不变。字符串里的数照常转换。

## 示例

```js
const sun = new GradientDrawable();
sun.colors = ['#fff3b0', '#ff9f1c'];
sun.gradientType = 'radialGradient';
sun.gradientRadius = 80;
sun.gradientCenterY = 1;
console.log(sun.gradientCenterY);
```

**结果**：控制台输出 `1`。放射渐变的中心在底边的正中，颜色从底边向上散开。

## 对应的 Android API

`GradientDrawable.setGradientCenter(float x, float y)`、`getGradientCenterY()`。Java 一次设两个，这里拆成两个属性。

## 参见

- [`gradientCenterX`](gradientcenterx.md)
- [`gradientType`](gradienttype.md)
