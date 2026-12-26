---
type: reference
native: "android.graphics.drawable.Drawable#setLevel"
---

# `Drawable`：`level` 属性

**`level`** 属性是 [`Drawable`](../drawable.md) 的级别（0 到 10000 的整数），用于在开启 [`useLevel`](../gradient-drawable/uselevel.md) 时按比例绘制，比如把环形 [`GradientDrawable`](../gradient-drawable.md) 当作进度环。

## 值

0 到 10000 的整数。传入小数时只取整数部分（向零截断）。

- 可读：是。
- 可写：是。随时能写，和 `Drawable` 有没有用在视图上无关。
- 默认值：`0`。

### 写错时

- 不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`。
- 不在 0 到 10000 之间：抛 `RangeError`。
- 抛了之后值不变。

## 示例

```js
const ring = new GradientDrawable();
ring.shape = 'ring';
ring.useLevel = true;
ring.level = 5000;
ring.color = '#1e88e5';
```

**效果**：画出一个半圆（50%）进度环。

## 对应的 Android API

`Drawable.setLevel(int)` 和 `getLevel()`。

## 参见

- [`GradientDrawable`：`useLevel`](../gradient-drawable/uselevel.md)：开启后才按 `level` 绘制
