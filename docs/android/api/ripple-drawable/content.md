---
type: reference
native: "android.graphics.drawable.RippleDrawable#RippleDrawable(ColorStateList,Drawable,Drawable)"
---

# `RippleDrawable`：`content` 属性

**`content`** 属性是画在水波下面的 [`Drawable`](../drawable.md)：平时就显示的底，比如按钮的底色和圆角。没有 [`mask`](mask.md) 时，水波也限在它的范围里。

## 值

一个 `Drawable`，或者 `null`。

- 可读：是。读回的是写进去的那个对象。
- 可写：是。随时能写，包括 `RippleDrawable` 已经用在视图上的时候；换了之后用着它的每个视图都跟着变。
- 默认值：`null`：没有底，平时是透明的。
- 改 `content` 自己的属性（比如它的颜色），水波下面的底也跟着变。

### 写错时

抛异常，值不变：

- 不是 `Drawable` 也不是 `null`：抛 `TypeError`，比如 `content: expected a Drawable, got Object`。
- 写的是这个 `RippleDrawable` 自己，或者是往下几层里含着它的 `Drawable`（会成环）：抛 `DOMException`，`name` 是 `'HierarchyRequestError'`，消息是 `Failed to set the 'content' property on 'RippleDrawable': the drawable contains this one`。

`undefined` 得到 `null`。

## 示例

```js
const base = new GradientDrawable();
base.color = '#e8e8ff';
base.cornerRadius = 24;
const ripple = new RippleDrawable('#00000040');
ripple.content = base;
console.log(ripple.content === base);
```

**结果**：控制台输出 `true`。用作背景时，平时是浅紫色的圆角底，按下时水波限在圆角里。

```js
const ripple2 = new RippleDrawable('#000000');
try {
  ripple2.content = ripple2;
} catch (err) {
  if (err instanceof DOMException) console.log(err.name);
}
```

**结果**：控制台输出 `HierarchyRequestError`。

## 对应的 Android API

Java 的 `RippleDrawable` 只能在构造时给内容：`new RippleDrawable(color, content, mask)` 的第二个参数。这里是可写的属性。

## 参见

- [`mask`](mask.md)：限定水波的范围
- [`GradientDrawable`](../gradient-drawable.md)：常用来做底
