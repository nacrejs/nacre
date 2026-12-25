---
type: reference
native: "android.graphics.drawable.GradientDrawable#setGradientType"
---

# `GradientDrawable`：`gradientType` 属性

**`gradientType`** 属性是渐变的种类：颜色沿什么路线变化。

## 值

下面的字符串之一：

| 取值 | 渐变 | 由谁决定 |
| --- | --- | --- |
| `'linearGradient'` | 线性：颜色沿一条直线变化 | 方向是 [`orientation`](orientation.md) |
| `'radialGradient'` | 放射：颜色从中心向外一圈一圈变化 | 中心是 [`gradientCenterX`](gradientcenterx.md)、[`gradientCenterY`](gradientcentery.md)，半径是 [`gradientRadius`](gradientradius.md) |
| `'sweepGradient'` | 扫描：颜色绕着中心转一圈变化 | 中心是 `gradientCenterX`、`gradientCenterY` |

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`'linearGradient'`。
- 只有 [`colors`](colors.md) 不是 `null` 时才有渐变，这个属性才起作用。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] gradientType has no value "linear"; expected one of: linearGradient / radialGradient / sweepGradient, ignored
```

## 示例

```js
const glow = new GradientDrawable();
glow.shape = 'oval';
glow.colors = ['#ffffff', '#3366cc'];
glow.gradientType = 'radialGradient';
glow.gradientRadius = 60;
console.log(glow.gradientType);
```

**结果**：控制台输出 `radialGradient`。用作一个 120 dp 见方的视图的背景时，中间是白色，向外 60 dp 渐变成蓝色。

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.colors = ['#ff0000', '#ffff00', '#ff0000'];
ring.gradientType = 'sweepGradient';
```

**效果**：一个圆环，颜色绕着中心从红色转到黄色再转回红色。

## 对应的 Android API

`GradientDrawable.setGradientType(int)` 和 `getGradientType()`。`GradientDrawable.RADIAL_GRADIENT` 写成 `'radialGradient'`，其余同理。

## 参见

- [`colors`](colors.md)：渐变的颜色
- [`orientation`](orientation.md)、[`gradientRadius`](gradientradius.md)
