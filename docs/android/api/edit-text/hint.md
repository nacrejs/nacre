---
type: reference
native: "android.widget.TextView#setHint"
---

# `EditText`：`hint` 属性

**`hint`** 属性是输入框没有内容时显示的提示文字，比如「请输入手机号」。

## 值

字符串，或者 `null`。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`null`，不显示提示。
- 输入框有内容时不显示提示，内容删光后重新显示。
- 提示不算内容：显示着提示时，[`text`](text.md) 读到的是 `''`。
- 提示的颜色是 [`hintTextColor`](hinttextcolor.md)。

### 写错时

不报错。不是字符串的值按 `String()` 转换：`field.hint = 5` 读回 `'5'`。`undefined` 得到 `null`。

## 示例

```js
const field = new EditText();
field.hint = '请输入手机号';
console.log(field.hint, field.text === '');
```

**结果**：控制台输出 `请输入手机号 true`。放进页面后，空的输入框里显示「请输入手机号」，用户打字后提示消失。

## 对应的 Android API

`TextView.setHint(CharSequence)` 和 `getHint()`。

## 参见

- [`hintTextColor`](hinttextcolor.md)：提示的颜色
- [做一个输入框](../../guides/text-input.md#显示提示文字)
