---
type: reference
native: "android.graphics.drawable.GradientDrawable#setCornerRadius"
---

# `GradientDrawable`：`cornerRadius` 属性

**`cornerRadius`** 属性是矩形四个角的圆角半径，单位是 [dp](../units.md)。四个角一样。

## 值

数，dp，0 或更大，可以是小数。

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`0`，直角。
- 写它时 [`cornerRadii`](cornerradii.md) 变成 `null`：四个角都用这个半径。
- `cornerRadii` 不是 `null` 时用的是 `cornerRadii`，这个值不起作用但保留着；`cornerRadii` 改回 `null` 时又用它。
- 半径大于等于视图高度的一半时，短边两头是半圆，适合做胶囊形的按钮。
- 只对矩形（[`shape`](shape.md) 是 `'rectangle'`）起作用。
- 只有背景是圆角，视图里的内容（图片、子视图）还是方的；要让内容也圆角，在视图上写 [`clipToOutline`](../view/cliptooutline.md)。

### 写错时

- 不是有限的数：抛 `TypeError`，比如 `cornerRadius: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `cornerRadius: expected a number not less than 0, got -1`。
- 抛了之后值不变。字符串里的数照常转换。

## 示例

```js
const card = new GradientDrawable();
card.color = '#ffffff';
card.cornerRadius = 12;
console.log(card.cornerRadius, card.cornerRadii);
```

**结果**：控制台输出 `12 null`。四个角都是 12 dp 的圆角。

```js
const pill = new TextView();
pill.text = '立即购买';
pill.layout = { height: 40 };
pill.paddingStart = 20;
pill.paddingEnd = 20;
pill.gravity = ['centerVertical'];
const bg = new GradientDrawable();
bg.color = '#ff6b00';
bg.cornerRadius = 20;
pill.background = bg;
```

**效果**：放进页面后是一个 40 dp 高、两头半圆的橙色按钮。

## 对应的 Android API

`GradientDrawable.setCornerRadius(float)` 和 `getCornerRadius()`。Java 收像素，这里是 dp。

## 参见

- [`cornerRadii`](cornerradii.md)：每个角单独设
- [`View`：`clipToOutline`](../view/cliptooutline.md)：让内容也按圆角裁切
