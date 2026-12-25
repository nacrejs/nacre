---
type: reference
native: "android.widget.TextView#setTextSelectHandleLeft"
---

# `TextView`：`textSelectHandleLeft` 属性

**`textSelectHandleLeft`** 属性是选中一段文字时，选中范围开头那一端的选择柄，一个 [`Drawable`](../drawable.md)。选中一段文字时，范围的两端各有一个小把手，用手指拖它们调整选中的范围。从左往右写的文字里，开头那一端在左边。

## 值

`Drawable`，或者 `null`（系统主题自带的选择柄）。

- 可读：是。读回的是写进去的同一个对象。
- 可写：是。视图自由时也能写。
- 默认值：`null`，用系统主题自带的选择柄。写回 `null`，换回系统主题自带的。
- 末尾那一端是 [`textSelectHandleRight`](textselecthandleright.md)。两个一般成对写。
- 出现在 [`EditText`](../edit-text.md) 里，和 [`isTextSelectable`](istextselectable.md) 是 `true` 的 `TextView` 里。
- 选择柄的大小是这个 `Drawable` 自己想要的宽和高，比如 `GradientDrawable` 的 [`intrinsicWidth`](../gradient-drawable/intrinsicwidth.md) 和 [`intrinsicHeight`](../gradient-drawable/intrinsicheight.md)。

### 写错时

不是 `Drawable` 也不是 `null`：抛 `TypeError`，值不变。比如颜色字符串：`textSelectHandleLeft: expected a Drawable, got "#ff0000"`。`undefined` 等于 `null`。

## 示例

```js
const knob = new GradientDrawable();
knob.shape = 'oval';
knob.color = '#007aff';
knob.intrinsicWidth = 20;
knob.intrinsicHeight = 20;

const orderNo = new TextView();
orderNo.text = '订单号 2026120500123';
orderNo.isTextSelectable = true;
orderNo.textSelectHandleLeft = knob;
orderNo.textSelectHandleRight = knob;
console.log(orderNo.textSelectHandleLeft === knob);
```

**结果**：控制台输出 `true`。放进页面后，用户长按选中一段文字，选中范围的两端各是一个直径 20 dp 的蓝色圆点。

## 对应的 Android API

`TextView.setTextSelectHandleLeft(Drawable)` 和 `getTextSelectHandleLeft()`。Java 不收 `null`；这里的 `null` 换回系统主题自带的选择柄。

## 参见

- [`textSelectHandleRight`](textselecthandleright.md)：末尾那一端的选择柄
- [`textSelectHandle`](textselecthandle.md)：光标下面的选择柄
- [`isTextSelectable`](istextselectable.md)：用户能不能长按选中文字
