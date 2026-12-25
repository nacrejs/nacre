---
type: reference
native: "android.widget.TextView#setInputType"
---

# `EditText`：`isSuggestionsEnabled` 属性

**`isSuggestionsEnabled`** 属性表示键盘是否根据已经打的字显示候选词。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`。
- `true`：键盘可以在按键上方显示候选词，用户点一个就把它填进输入框。
- `false`：要求键盘不显示候选词。验证码、账号这类不是自然语言的内容适合关掉。
- 只对文字类的 [`inputType`](inputtype.md) 起作用。
- 这是给输入法的设置：显不显示由输入法决定。

### 写错时

不报错。值按真假转换：`0` 得到 `false`，`'false'` 得到 `true`，因为非空字符串为真。

## 示例

```js
const account = new EditText();
account.hint = '账号';
account.isMultiline = false;
account.isSuggestionsEnabled = false;
```

**效果**：用户在账号框里打字时，键盘上方不出现候选词。

## 对应的 Android API

`TextView.setInputType(int)` 里的 `InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS` 标记，意思相反：`false` 时加上这个标记。

## 参见

- [`isAutoCorrectEnabled`](isautocorrectenabled.md)：自动纠正拼写
- [`inputType`](inputtype.md)：输入的种类
