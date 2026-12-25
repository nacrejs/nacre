---
type: reference
native: "android.graphics.drawable.GradientDrawable#setSize"
---

# `GradientDrawable`：`intrinsicHeight` 属性

**`intrinsicHeight`** 属性是这个 `Drawable` 自己想要的高度，单位是 [dp](../units.md)。用在 [`ImageView`](../image-view.md) 里，或者做一个没有内容、大小由背景决定的视图时，它决定尺寸。

## 值

数，dp，0 或更大，可以是小数；或者 `null`。

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`null`：没有想要的高度，大小完全由用它的视图决定。
- 交给系统时按四舍五入换成整数像素，不是 0 的至少 1 像素。
- 宽度是 [`intrinsicWidth`](intrinsicwidth.md)。

### 写错时

- 不是有限的数：抛 `TypeError`，比如 `intrinsicHeight: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `intrinsicHeight: expected a number not less than 0, got -1`。
- 抛了之后值不变。`undefined` 得到 `null`。

## 示例

```js
const bar = new GradientDrawable();
bar.color = '#e5e5ea';
bar.intrinsicHeight = 48.5;
console.log(bar.intrinsicHeight, bar.intrinsicWidth);
```

**结果**：控制台输出 `48.5 null`。

## 对应的 Android API

`GradientDrawable.setSize(int width, int height)` 和 `getIntrinsicHeight()`。Java 一次设宽和高，收像素、用 −1 表示没有；这里拆成两个属性，是 dp，用 `null`。

## 参见

- [`intrinsicWidth`](intrinsicwidth.md)
