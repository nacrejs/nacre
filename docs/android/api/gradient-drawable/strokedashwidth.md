---
type: reference
native: "android.graphics.drawable.GradientDrawable#setStroke"
---

# `GradientDrawable`：`strokeDashWidth` 属性

**`strokeDashWidth`** 属性把边框画成虚线：它是每一段实线的长度，单位是 [dp](../units.md)。段与段之间的空隙是 [`strokeDashGap`](strokedashgap.md)。

## 值

数，dp，0 或更大，可以是小数。

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`0`，实线。
- 不是 0 时边框是虚线。[`strokeWidth`](strokewidth.md) 是 0 时没有边框，这个值不起作用。

### 写错时

- 不是有限的数：抛 `TypeError`，比如 `strokeDashWidth: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `strokeDashWidth: expected a number not less than 0, got -1`。
- 抛了之后值不变。

## 示例

```js
const dropZone = new GradientDrawable();
dropZone.cornerRadius = 12;
dropZone.strokeWidth = 1.5;
dropZone.strokeColor = '#999999';
dropZone.strokeDashWidth = 6;
dropZone.strokeDashGap = 4;
console.log(dropZone.strokeDashWidth, dropZone.strokeDashGap);
```

**结果**：控制台输出 `6 4`。边框是灰色虚线：6 dp 一段，隔 4 dp。

## 对应的 Android API

`GradientDrawable.setStroke(int width, int color, float dashWidth, float dashGap)` 的第三个参数。Java 收像素，这里是 dp。

## 参见

- [`strokeDashGap`](strokedashgap.md)：段与段之间的空隙
- [`strokeWidth`](strokewidth.md)
