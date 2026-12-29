---
type: reference
native: android.text.InputType
---

# `InputType`

**`InputType`** 提供用于设置 [`TextView.inputType`](text-view.md) 与 [`EditText`](edit-text.md) 软键盘类型和输入行为的位标志常量，可按位或（`|`）组合使用。

**继承关系**：没有父类。

## 构造函数

不能用 `new` 创建。`new InputType()` 抛 `TypeError`。

## 静态属性

类型基类：

| 常量 | 说明 |
| --- | --- |
| `InputType.TYPE_CLASS_TEXT` | 普通文本输入 |
| `InputType.TYPE_CLASS_NUMBER` | 数字输入 |
| `InputType.TYPE_CLASS_PHONE` | 电话号码输入 |
| `InputType.TYPE_CLASS_DATETIME` | 日期时间输入 |

文本变体与标志：

| 常量 | 说明 |
| --- | --- |
| `InputType.TYPE_TEXT_VARIATION_NORMAL` | 默认文本变体 |
| `InputType.TYPE_TEXT_VARIATION_PASSWORD` | 密码（掩码显示） |
| `InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD` | 明文密码 |
| `InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS` | 电子邮件地址 |
| `InputType.TYPE_TEXT_VARIATION_URI` | 网址 URI |
| `InputType.TYPE_TEXT_FLAG_MULTI_LINE` | 允许多行文本 |
| `InputType.TYPE_TEXT_FLAG_IME_MULTI_LINE` | 建议输入法显示多行输入 |
| `InputType.TYPE_TEXT_FLAG_CAP_WORDS` | 每个单词首字母自动大写 |
| `InputType.TYPE_TEXT_FLAG_CAP_SENTENCES` | 每句首字母自动大写 |
| `InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS` | 全部字母自动大写 |
| `InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS` | 禁用输入法候选词建议 |

数字变体与标志：

| 常量 | 说明 |
| --- | --- |
| `InputType.TYPE_NUMBER_VARIATION_NORMAL` | 默认数字变体 |
| `InputType.TYPE_NUMBER_VARIATION_PASSWORD` | 数字密码 |
| `InputType.TYPE_NUMBER_FLAG_DECIMAL` | 允许小数点 |
| `InputType.TYPE_NUMBER_FLAG_SIGNED` | 允许正负号 |

## 示例

```js
const edit = new EditText(activity);
edit.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS;
```

## 对应的 Android API

`android.text.InputType`。

## 参见

- [`EditText`](edit-text.md)
- [`TextView`](text-view.md)
- [`EditorInfo`](editor-info.md)
- [做一个输入框](../guides/text-input.md)
