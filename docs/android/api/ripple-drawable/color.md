---
type: reference
native: "android.graphics.drawable.RippleDrawable#setColor"
---

# `RippleDrawable`：`color` 属性

**`color`** 属性是水波的颜色。

## 值

[颜色](../colors.md)字符串。

- 可读：是。读回的是写进去的字符串，空格和大小写都不变。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：构造时给的颜色。
- 水波盖在 [`content`](content.md) 上面，用半透明的颜色，底还看得见。

### 写错时

不抛异常。控制台输出一条警告，值不变：

```
[Nacre] color: "nope" is not a valid color, ignored
```

## 示例

```js
const ripple = new RippleDrawable('#00000020');
ripple.color = '#ff000040';
console.log(ripple.color);
```

**结果**：控制台输出 `#ff000040`。之后按下时的水波是半透明的红色。

## 对应的 Android API

`RippleDrawable.setColor(ColorStateList)`。这里写一个颜色字符串，不用 `ColorStateList`。

## 参见

- [`RippleDrawable()`](constructor.md)：构造时给颜色
