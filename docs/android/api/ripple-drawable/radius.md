---
type: reference
native: "android.graphics.drawable.RippleDrawable#setRadius"
---

# `RippleDrawable`：`radius` 属性

**`radius`** 属性是水波扩散的最大半径，单位是 [dp](../units.md)。

## 值

数，dp，0 或更大，可以是小数；或者 `null`。

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`null`：半径按视图的大小定，水波能铺满整个范围。
- 交给系统时按四舍五入换成整数像素，不是 0 的至少 1 像素。

### 写错时

- 不是有限的数：抛 `TypeError`，比如 `radius: expected a finite number, got "auto"`。「按视图的大小」写 `null`，不写 `'auto'`。
- 负数：抛 `RangeError`，比如 `radius: expected a number not less than 0, got -1`。
- 抛了之后值不变。`undefined` 得到 `null`。

## 示例

```js
const iconRipple = new RippleDrawable('#00000030');
iconRipple.radius = 24;
const icon = new ImageView();
icon.layout = { width: 48, height: 48 };
icon.background = iconRipple;
console.log(iconRipple.radius);
```

**结果**：控制台输出 `24`。按下图标时，水波最多扩散到 24 dp，是一个圆。

## 对应的 Android API

`RippleDrawable.setRadius(int)` 和 `getRadius()`。Java 收像素，用 `RippleDrawable.RADIUS_AUTO` 表示按视图的大小；这里是 dp，用 `null`。

## 参见

- [`mask`](mask.md)：用形状限定水波的范围
