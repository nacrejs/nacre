---
type: reference
native: "android.graphics.drawable.GradientDrawable#setShape"
---

# `GradientDrawable`：`shape` 属性

**`shape`** 属性是 [`GradientDrawable`](../gradient-drawable.md) 画的形状。形状铺满 `Drawable` 所在的范围，比如用作背景时就是视图的大小。

## 值

下面的字符串之一：

| 取值 | 形状 |
| --- | --- |
| `'rectangle'` | 矩形。可以用 [`cornerRadius`](cornerradius.md)、[`cornerRadii`](cornerradii.md) 加圆角 |
| `'oval'` | 贴着四条边的椭圆。范围是正方形时是圆 |
| `'line'` | 一条横穿中间的水平线，用边框（[`strokeWidth`](strokewidth.md)、[`strokeColor`](strokecolor.md)）画 |
| `'ring'` | 圆环。大小由 [`innerRadius`](innerradius.md)、[`thickness`](thickness.md) 或者它们的比例决定 |

- 可读：是。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`'rectangle'`。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] shape has no value "circle"; expected one of: rectangle / oval / line / ring, ignored
```

要画圆，写 `'oval'`，再让视图的宽和高一样。

## 示例

```js
const avatar = new View();
avatar.layout = { width: 40, height: 40 };
const circle = new GradientDrawable();
circle.shape = 'oval';
circle.color = '#cfd8dc';
avatar.background = circle;
console.log(circle.shape);
```

**结果**：控制台输出 `oval`。放进页面后，`avatar` 是一个直径 40 dp 的灰色圆。

```js
const divider = new View();
divider.layout = { width: 'matchParent', height: 9 };
const line = new GradientDrawable();
line.shape = 'line';
line.strokeWidth = 1;
line.strokeColor = '#e0e0e0';
line.strokeDashWidth = 4;
line.strokeDashGap = 4;
divider.background = line;
```

**效果**：放进页面后，`divider` 正中是一条 1 dp 的浅灰色虚线。

## 对应的 Android API

`GradientDrawable.setShape(int)` 和 `getShape()`。`GradientDrawable.OVAL` 写成 `'oval'`，其余同理。

## 参见

- [`cornerRadius`](cornerradius.md)：矩形的圆角
- [`innerRadius`](innerradius.md)、[`thickness`](thickness.md)：圆环的大小
