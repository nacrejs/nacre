---
type: reference
native: "android.view.View#setClipBounds"
---

# `View`：`clipBounds` 属性

**`clipBounds`** 属性是视图画的范围：视图只画这个矩形里面的部分，外面的不画。背景、内容和子视图都按它裁。

## 值

一个矩形 `{ x, y, width, height }`，或者 `null`。单位是 [dp](../units.md)，相对视图的左上角。

**`x`**、**`y`**

数，矩形左上角的位置。可以是负数和小数。

**`width`**、**`height`**

数，矩形的宽和高。不能是负数。

- 可读：是。读回的是一个冻结的对象，四个数是写进去的值。
- 可写：是。视图自由时也能写，放进页面之后生效。
- 默认值：`null`，整个视图都画。
- 写 `null` 去掉裁剪。`undefined` 等于 `null`。
- 只有 JS 自己会改它，所以没有变化事件。
- 实测：背景是一整块红色的视图，`clipBounds` 写成左半边之后，右半边不再画红色。
- 只管画在哪：不改视图的大小和排版。被裁掉的地方点了照样收到触摸。
- 矩形是写死的数，视图的大小变了它不跟着变。

### 写错时

抛异常，值不变：

- 不是对象也不是 `null`（比如写一个数）：抛 `TypeError`，`clipBounds: expected an object { x, y, width, height }, got 5`。
- 少了一项：抛 `TypeError`，比如 `clipBounds: height is required`。
- 某一项不是有限的数：抛 `TypeError`，比如 `clipBounds.x: expected a finite number, got "a"`。字符串里的数照常转换。
- 宽或高是负数：抛 `RangeError`，比如 `clipBounds: height -1 is negative`。

## 示例

```js
const banner = new View();
banner.layout = { width: 200, height: 100 };
banner.background = new ColorDrawable('#ff0000');
banner.clipBounds = { x: 0, y: 0, width: 100, height: 100 };
console.log(JSON.stringify(banner.clipBounds));
```

**结果**：控制台输出 `{"x":0,"y":0,"width":100,"height":100}`。`banner` 放进页面后，只有左半边画成红色，右半边不画，露出后面的东西。

```js
const progress = 0.3;
const bar = new View();
bar.layout = { width: 300, height: 8 };
bar.background = new ColorDrawable('#34c759');
bar.clipBounds = { x: 0, y: 0, width: 300 * progress, height: 8 };
```

**效果**：`bar` 放进页面后，绿色的进度条只露出左边的 90 dp。进度变了，按新的进度重写 `clipBounds`。

## 对应的 Android API

`View.setClipBounds(Rect)` 和 `getClipBounds()`。Java 的 `Rect` 是左、上、右、下四条边，单位是像素；这里是 `{ x, y, width, height }`，单位是 dp。`setClipBounds(null)` 写成 `null`。

## 参见

- [`clipToOutline`](cliptooutline.md)：按轮廓裁，比如圆角
- [`frame`](frame.md)：视图排好版之后的大小
- [单位](../units.md)：dp
