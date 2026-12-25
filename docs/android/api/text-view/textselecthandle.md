---
type: reference
native: "android.widget.TextView#setTextSelectHandle"
---

# `TextView`：`textSelectHandle` 属性

**`textSelectHandle`** 属性是光标下面的选择柄，一个 [`Drawable`](../drawable.md)。用户点一下输入框里的文字，光标下面出现一个小把手，用手指拖它可以移动光标。

## 值

`Drawable`，或者 `null`（系统主题自带的选择柄）。

- 可读：是。读回的是写进去的同一个对象。
- 可写：是。视图自由时也能写。
- 默认值：`null`，用系统主题自带的选择柄。写回 `null`，换回系统主题自带的。
- 只在能输入的 [`EditText`](../edit-text.md) 里出现。选中一段文字时两端的选择柄是 [`textSelectHandleLeft`](textselecthandleleft.md) 和 [`textSelectHandleRight`](textselecthandleright.md)。
- 选择柄的大小是这个 `Drawable` 自己想要的宽和高，比如 `GradientDrawable` 的 [`intrinsicWidth`](../gradient-drawable/intrinsicwidth.md) 和 [`intrinsicHeight`](../gradient-drawable/intrinsicheight.md)。
- 写进去之后再改这个 `Drawable` 的属性，要等选择柄消失、再画出来时才看得到变化。

### 写错时

不是 `Drawable` 也不是 `null`：抛 `TypeError`，值不变。比如颜色字符串：`textSelectHandle: expected a Drawable, got "#ff0000"`。`undefined` 等于 `null`。

## 示例

```js
const knob = new GradientDrawable();
knob.shape = 'oval';
knob.color = '#007aff';
knob.intrinsicWidth = 20;
knob.intrinsicHeight = 20;

const field = new EditText();
field.textSelectHandle = knob;
console.log(field.textSelectHandle === knob);
```

**结果**：控制台输出 `true`。放进页面后，用户点输入框里的文字，光标下面出现一个直径 20 dp 的蓝色圆点。

## 对应的 Android API

`TextView.setTextSelectHandle(Drawable)` 和 `getTextSelectHandle()`。Java 不收 `null`；这里的 `null` 换回系统主题自带的选择柄。

## 参见

- [`textSelectHandleLeft`](textselecthandleleft.md)、[`textSelectHandleRight`](textselecthandleright.md)：选中范围两端的选择柄
- [`textCursorDrawable`](textcursordrawable.md)：光标
- [`GradientDrawable`](../gradient-drawable.md)
