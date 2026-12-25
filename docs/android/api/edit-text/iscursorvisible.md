---
type: reference
native: "android.widget.TextView#setCursorVisible"
---

# `EditText`：`isCursorVisible` 属性

**`isCursorVisible`** 属性表示输入框有焦点时显不显示闪烁的光标。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`。
- `true`：有焦点时显示光标。
- `false`：不显示光标。用户照样能打字，[`selection`](selection.md) 照常记着光标的位置。

### 写错时

不报错。值按真假转换：`0` 得到 `false`。

## 示例

```js
const code = new EditText();
code.inputType = 'number';
code.maxLength = 4;
code.isCursorVisible = false;
console.log(code.isCursorVisible);
```

**结果**：控制台输出 `false`。放进页面、拿到焦点后，输入框里不显示光标，用户照样能输入 4 位数字。

## 对应的 Android API

`TextView.setCursorVisible(boolean)` 和 `isCursorVisible()`。

## 参见

- [`selection`](selection.md)：光标的位置
