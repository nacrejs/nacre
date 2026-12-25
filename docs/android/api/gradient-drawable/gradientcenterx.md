---
type: reference
native: "android.graphics.drawable.GradientDrawable#setGradientCenter"
---

# `GradientDrawable`：`gradientCenterX` 属性

**`gradientCenterX`** 属性是渐变中心的横坐标，用 `Drawable` 宽度的比例表示：0 是左边，0.5 是正中，1 是右边。放射渐变从这个中心向外变化，扫描渐变绕着它转。

## 值

数，比例，可以是小数，也可以在 0 到 1 外面（中心在形状外面）。

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`0.5`。
- 纵坐标是 [`gradientCenterY`](gradientcentery.md)。

### 写错时

不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `gradientCenterX: expected a finite number, got "x"`，值不变。字符串里的数照常转换。

## 示例

```js
const spot = new GradientDrawable();
spot.colors = ['#ffffff', '#cccccc'];
spot.gradientType = 'radialGradient';
spot.gradientRadius = 100;
spot.gradientCenterX = 0.25;
spot.gradientCenterY = 0.25;
console.log(spot.gradientCenterX, spot.gradientCenterY);
```

**结果**：控制台输出 `0.25 0.25`。放射渐变的中心在左上四分之一处。

## 对应的 Android API

`GradientDrawable.setGradientCenter(float x, float y)`、`getGradientCenterX()`。Java 一次设两个，这里拆成 `gradientCenterX`、`gradientCenterY` 两个属性。

## 参见

- [`gradientCenterY`](gradientcentery.md)
- [`gradientType`](gradienttype.md)
