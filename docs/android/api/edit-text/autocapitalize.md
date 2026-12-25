---
type: reference
native: "android.widget.TextView#setInputType"
---

# `EditText`：`autoCapitalize` 属性

**`autoCapitalize`** 属性表示键盘会自动把哪些英文字母打成大写。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'none'` | 不自动大写。默认值 |
| `'characters'` | 每个字母都打成大写 |
| `'words'` | 每个词的第一个字母打成大写 |
| `'sentences'` | 每句话的第一个字母打成大写 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'none'`。
- 只对文字类的 [`inputType`](inputtype.md) 起作用，数字类和其他种类上不起作用。
- 这是给输入法的设置：键盘照不照它做由输入法决定，只影响用户在键盘上打的字，不改用代码写的 `text`。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，`autoCapitalize` 保持原来的值。

```
[Nacre] autoCapitalize has no value "all"; expected one of: none / characters / words / sentences, ignored
```

## 示例

```js
const fullName = new EditText();
fullName.hint = 'Full name';
fullName.inputType = 'personName';
fullName.autoCapitalize = 'words';
```

**效果**：用户打 `john smith` 时，键盘打出 `John Smith`。

## 对应的 Android API

`TextView.setInputType(int)` 里的三个标记：`InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS` 写成 `'characters'`，`TYPE_TEXT_FLAG_CAP_WORDS` 写成 `'words'`，`TYPE_TEXT_FLAG_CAP_SENTENCES` 写成 `'sentences'`，都不加是 `'none'`。

## 参见

- [`inputType`](inputtype.md)：输入的种类
- [`isAutoCorrectEnabled`](isautocorrectenabled.md)：自动纠正拼写
