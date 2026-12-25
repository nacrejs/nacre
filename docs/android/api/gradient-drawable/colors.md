---
type: reference
native: "android.graphics.drawable.GradientDrawable#setColors"
---

# `GradientDrawable`：`colors` 属性

**`colors`** 属性是 [`GradientDrawable`](../gradient-drawable.md) 的渐变填充：渐变经过的一组颜色，可以给每个颜色指定位置。

## 值

`null`，或者一个数组，有两种写法：

- **只写颜色**：`['#ff0000', '#00ff00', '#0000ff']`。颜色沿渐变均匀分布，第一个在起点，最后一个在终点。
- **颜色加位置**：`[{ color: '#ff0000', offset: 0 }, { color: '#00ff00', offset: 0.2 }, { color: '#0000ff', offset: 1 }]`。`offset` 是这个颜色在渐变上的位置，0 是起点，1 是终点。

一个数组里只能用一种写法。至少两个颜色。

- 可读：是。读回的是一份冻结的数组，每一项照写进去的样子：颜色是写进去的字符串，带位置的每一项也是冻结的对象。没有再写时，每次读到同一个数组。写进去之后再改原来的数组，属性不变。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`null`，没有渐变。
- 写一组颜色时，纯色 [`color`](color.md) 变成 `null`：纯色和渐变只能有一种。写 `null` 只去掉渐变。
- 渐变的种类、方向和中心见 [`gradientType`](gradienttype.md)、[`orientation`](orientation.md)、[`gradientCenterX`](gradientcenterx.md)。

### 写错时

- 有一个颜色不合法：不抛异常，控制台输出一条警告，整个数组都不生效，值不变。比如 `[Nacre] colors: "nope" is not a valid color, ignored`。
- 不是数组（比如一个颜色字符串）：抛 `TypeError`，比如 `colors: expected an array, got "#000000"`。
- 少于两个颜色：抛 `RangeError`，比如 `colors: a gradient needs at least 2 colors, got 1`。空数组也是。
- 有的带位置、有的不带：抛 `TypeError`：`colors: either every color has an offset ({ color, offset }) or none does`。
- 带位置的一项少了 `color` 或 `offset`：抛 `TypeError`，比如 `colors: required member color is undefined.`。
- `offset` 不是有限的数：抛 `TypeError`，比如 `colors: expected a finite number, got "x"`。
- `offset` 不在 0 到 1 之间：抛 `RangeError`，比如 `colors: expected a number between 0 and 1, got 1.5`。
- 抛了之后值不变。`offset` 里的字符串照常转换：`'0'` 得到 0。

## 示例

```js
const bg = new GradientDrawable();
bg.colors = ['#ff9a9e', '#fad0c4'];
console.log(JSON.stringify(bg.colors), Object.isFrozen(bg.colors));
```

**结果**：控制台输出 `["#ff9a9e","#fad0c4"] true`。放进页面后，从上到下由粉红渐变到浅橙。

```js
const bar = new GradientDrawable();
bar.orientation = 'leftRight';
bar.colors = [
  { color: '#34c759', offset: 0 },
  { color: '#34c759', offset: 0.7 },
  { color: '#e5e5ea', offset: 0.7 },
  { color: '#e5e5ea', offset: 1 },
];
```

**效果**：左边 70% 是绿色，右边 30% 是灰色，中间没有过渡：两个颜色在同一个位置相接。可以用来画一条进度条。

## 对应的 Android API

`GradientDrawable.setColors(int[])` 和 `setColors(int[], float[])`，`getColors()`。两个数组合成一个：每一项是颜色，或者 `{ color, offset }`。Java 的构造 `GradientDrawable(Orientation, int[])` 写成建好之后设 `orientation` 和 `colors`。

## 参见

- [`color`](color.md)：纯色填充
- [`gradientType`](gradienttype.md)：线性、放射还是扫描
- [`orientation`](orientation.md)：线性渐变的方向
