---
type: reference
native: "android.widget.TextView#setHintTextColor"
---

# `EditText`：`hintTextColor` 属性

**`hintTextColor`** 属性是提示文字（[`hint`](hint.md)）的颜色。

## 值

颜色字符串，写法见[颜色](../colors.md)。

- 可读：是。读回的是写进去的字符串，不做规范化：写 `'#FF0000'` 读回 `'#FF0000'`。
- 可写：是。视图自由时也能写。
- 默认值：`'#00000099'`，60% 不透明度的黑色。
- 只影响提示，不影响内容的颜色。内容的颜色是继承自 `TextView` 的 [`textColor`](../text-view/textcolor.md)。

### 写错时

不抛异常。控制台输出一条警告，颜色保持原来的值：

```
[Nacre] hintTextColor: "nope" is not a valid color, ignored
```

## 示例

```js
const field = new EditText();
field.hint = '搜索';
field.hintTextColor = '#999999';
console.log(field.hintTextColor);
```

**结果**：控制台输出 `#999999`。放进页面后，「搜索」显示成灰色。

## 对应的 Android API

`TextView.setHintTextColor(int)` 和 `getCurrentHintTextColor()`。Java 的整数颜色在这里写成 CSS 的字符串，透明度在最后：Java 的 `0x99000000` 写成 `'#00000099'`。

## 参见

- [`hint`](hint.md)：提示文字
- [颜色](../colors.md)：颜色的写法
