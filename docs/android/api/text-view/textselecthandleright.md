---
type: reference
native: "android.widget.TextView#setTextSelectHandleRight"
---

# `TextView`：`textSelectHandleRight` 属性

**`textSelectHandleRight`** 属性是选中一段文字时，选中范围末尾那一端的选择柄，一个 [`Drawable`](../drawable.md)。选中一段文字时，范围的两端各有一个小把手，用手指拖它们调整选中的范围。从左往右写的文字里，末尾那一端在右边。

## 值

`Drawable`，或者 `null`（系统主题自带的选择柄）。

- 可读：是。读回的是写进去的同一个对象。
- 可写：是。视图自由时也能写。
- 默认值：`null`，用系统主题自带的选择柄。写回 `null`，换回系统主题自带的。
- 开头那一端是 [`textSelectHandleLeft`](textselecthandleleft.md)。两个一般成对写。
- 出现在 [`EditText`](../edit-text.md) 里，和 [`isTextSelectable`](istextselectable.md) 是 `true` 的 `TextView` 里。
- 选择柄的大小是这个 `Drawable` 自己想要的宽和高，比如 `GradientDrawable` 的 [`intrinsicWidth`](../gradient-drawable/intrinsicwidth.md) 和 [`intrinsicHeight`](../gradient-drawable/intrinsicheight.md)。

### 写错时

不是 `Drawable` 也不是 `null`：抛 `TypeError`，值不变。比如颜色字符串：`textSelectHandleRight: expected a Drawable, got "#ff0000"`。`undefined` 等于 `null`。

## 示例

```js
const knob = new GradientDrawable();
knob.shape = 'rectangle';
knob.color = '#34c759';
knob.cornerRadius = 4;
knob.intrinsicWidth = 16;
knob.intrinsicHeight = 24;

const field = new EditText();
field.text = '选中这一段文字';
field.textSelectHandleRight = knob;
console.log(field.textSelectHandleRight === knob);
```

**结果**：控制台输出 `true`。放进页面后，用户选中一段文字，选中范围末尾那一端是一个 16 × 24 dp 的绿色圆角矩形，开头那一端还是系统主题自带的。

## 对应的 Android API

`TextView.setTextSelectHandleRight(Drawable)` 和 `getTextSelectHandleRight()`。Java 不收 `null`；这里的 `null` 换回系统主题自带的选择柄。

## 参见

- [`textSelectHandleLeft`](textselecthandleleft.md)：开头那一端的选择柄
- [`textSelectHandle`](textselecthandle.md)：光标下面的选择柄
- [`GradientDrawable`](../gradient-drawable.md)
