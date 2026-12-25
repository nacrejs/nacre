---
type: reference
native: "android.widget.TextView#setTextCursorDrawable"
---

# `TextView`：`textCursorDrawable` 属性

**`textCursorDrawable`** 属性是输入框里闪烁的光标，一个 [`Drawable`](../drawable.md)。`Drawable` 是一块能画出来的东西：一种颜色、一个渐变的圆角矩形、一张图片。

## 值

`Drawable`，或者 `null`（系统主题自带的光标）。

- 可读：是。读回的是写进去的同一个对象。
- 可写：是。视图自由时也能写。
- 默认值：`null`，用系统主题自带的光标。写回 `null`，换回系统主题自带的光标。
- 光标只出现在能输入的 [`EditText`](../edit-text.md) 里。光标显不显示由 [`isCursorVisible`](../edit-text/iscursorvisible.md) 决定。
- 光标的宽度是这个 `Drawable` 自己想要的宽度，比如 `GradientDrawable` 的 [`intrinsicWidth`](../gradient-drawable/intrinsicwidth.md)；高度跟着这一行。
- 写进去之后再改这个 `Drawable` 的属性，要等光标消失、再画出来时才看得到变化。

### 写错时

不是 `Drawable` 也不是 `null`：抛 `TypeError`，值不变。比如颜色字符串：`textCursorDrawable: expected a Drawable, got "#ff0000"`。`undefined` 等于 `null`。

## 示例

```js
const cursor = new GradientDrawable();
cursor.color = '#ff3b30';
cursor.intrinsicWidth = 2;

const field = new EditText();
field.textCursorDrawable = cursor;
console.log(field.textCursorDrawable === cursor);
```

**结果**：控制台输出 `true`。放进页面、拿到焦点后，光标是一条 2 dp 宽的红色竖线。

## 对应的 Android API

`TextView.setTextCursorDrawable(Drawable)` 和 `getTextCursorDrawable()`。Java 里传 `null` 和这里不一样；这里的 `null` 是换回系统主题自带的光标。

## 参见

- [`textSelectHandle`](textselecthandle.md)：光标下面的选择柄
- [`isCursorVisible`](../edit-text/iscursorvisible.md)：显不显示光标
- [`GradientDrawable`](../gradient-drawable.md)：画一条有宽度的竖线
