---
type: reference
native: "android.graphics.drawable.RippleDrawable#RippleDrawable(ColorStateList,Drawable,Drawable)"
---

# `RippleDrawable`：`mask` 属性

**`mask`** 属性是限定水波范围的 [`Drawable`](../drawable.md)：水波只画在它不透明的地方。`mask` 自己不显示，颜色不重要，只看哪里不透明。

## 值

一个 `Drawable`，或者 `null`。

- 可读：是。读回的是写进去的那个对象。
- 可写：是。随时能写，包括 `RippleDrawable` 已经用在视图上的时候。
- 默认值：`null`：水波限在 [`content`](content.md) 的范围里；也没有 `content` 时，限在视图的范围里。

### 写错时

抛异常，值不变：

- 不是 `Drawable` 也不是 `null`：抛 `TypeError`，比如 `mask: expected a Drawable, got Object`。
- 写的是这个 `RippleDrawable` 自己，或者是往下几层里含着它的 `Drawable`（会成环）：抛 `DOMException`，`name` 是 `'HierarchyRequestError'`，消息是 `Failed to set the 'mask' property on 'RippleDrawable': the drawable contains this one`。

`undefined` 得到 `null`。

## 示例

```js
const shape = new GradientDrawable();
shape.color = '#000000';
shape.cornerRadius = 8;
const ripple = new RippleDrawable('#3366cc60');
ripple.mask = shape;
console.log(ripple.mask === shape, ripple.content);
```

**结果**：控制台输出 `true null`。用作背景时平时透明，按下时蓝色的水波限在 8 dp 的圆角矩形里。

## 对应的 Android API

Java 在构造时给遮罩（`new RippleDrawable(color, content, mask)` 的第三个参数），或者 `setDrawableByLayerId(android.R.id.mask, d)`。这里是可写的属性。

## 参见

- [`content`](content.md)：水波下面的底
- [`radius`](radius.md)：水波的最大半径
