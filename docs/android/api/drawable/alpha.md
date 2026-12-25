---
type: reference
native: "android.graphics.drawable.Drawable#setAlpha"
---

# `Drawable`：`alpha` 属性

**`alpha`** 属性是整个 [`Drawable`](../drawable.md) 的不透明度：0 是完全透明，1 是不变。它乘在 `Drawable` 自己的颜色上，比如半透明的颜色再乘 0.5 更透明。

## 值

数，0 到 1，可以是小数。

- 可读：是。
- 可写：是。随时能写，和 `Drawable` 有没有用在视图上无关。
- 默认值：`1`。
- 只改这个 `Drawable`。要连同视图的内容和子视图一起变透明，用视图的 [`alpha`](../view/alpha.md)。
- [`ColorDrawable`](../color-drawable.md) 的 [`color`](../color-drawable/color.md) 读回的还是写进去的颜色，不乘这个透明度。

### 写错时

- 不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `alpha: expected a finite number, got "x"`。
- 不在 0 到 1 之间：抛 `RangeError`，比如 `alpha: expected a number between 0 and 1, got 2`。Java 的 0–255 写法（`255`）也是这一种。
- 抛了之后值不变。字符串里的数照常转换：`'0.25'` 得到 0.25。

## 示例

```js
const overlay = new ColorDrawable('#000000');
overlay.alpha = 0.4;
console.log(overlay.alpha, overlay.color);
```

**结果**：控制台输出 `0.4 #000000`。用作前景时，是一层 40% 不透明的黑色。

## 对应的 Android API

`Drawable.setAlpha(int)` 和 `getAlpha()`。Java 的范围是 0–255，这里是 0–1。

## 参见

- [`View`：`alpha`](../view/alpha.md)：整个视图的不透明度
