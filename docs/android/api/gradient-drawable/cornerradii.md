---
type: reference
native: "android.graphics.drawable.GradientDrawable#setCornerRadii"
---

# `GradientDrawable`：`cornerRadii` 属性

**`cornerRadii`** 属性给矩形的每个角单独设圆角半径，单位是 [dp](../units.md)。每个角有水平和竖直两个半径，两个不一样时是椭圆形的角。

## 值

`null`，或者正好 8 个数的数组，每个 0 或更大：

```
[左上水平, 左上竖直, 右上水平, 右上竖直, 右下水平, 右下竖直, 左下水平, 左下竖直]
```

从左上角开始，顺时针，每个角先水平后竖直。

- 可读：是。读回的是一份冻结的数组。写进去之后再改原来的数组，属性不变。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`null`：四个角都用 [`cornerRadius`](cornerradius.md)。
- 写 `cornerRadii` 不改 `cornerRadius`。写 `null` 回到 `cornerRadius` 的值。
- 写 `cornerRadius` 时这个属性变成 `null`。

### 写错时

抛异常，值不变：

- 不是数组：`TypeError`，比如 `cornerRadii: expected an array, got 5`。
- 有一个不是有限的数：`TypeError`，比如 `cornerRadii: expected a finite number, got "x"`。
- 有负数：`RangeError`，比如 `cornerRadii: expected a number not less than 0, got -8`。
- 不是 8 个：`RangeError`，比如 `cornerRadii: expected 8 values, got 3`。

`undefined` 得到 `null`。

## 示例

```js
const sheet = new GradientDrawable();
sheet.color = '#ffffff';
sheet.cornerRadii = [16, 16, 16, 16, 0, 0, 0, 0];
console.log(JSON.stringify(sheet.cornerRadii));
```

**结果**：控制台输出 `[16,16,16,16,0,0,0,0]`。上面两个角是 16 dp 的圆角，下面两个是直角，适合从底部弹出的面板。

## 对应的 Android API

`GradientDrawable.setCornerRadii(float[])` 和 `getCornerRadii()`。Java 收像素，这里是 dp。Java 的 `setCornerRadii(null)` 会把半径清成 0；这里写 `null` 回到 `cornerRadius` 的值。

## 参见

- [`cornerRadius`](cornerradius.md)：四个角一样
