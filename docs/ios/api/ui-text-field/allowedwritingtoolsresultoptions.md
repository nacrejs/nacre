---
type: reference
native: UITextField.allowedWritingToolsResultOptions
---

# `UITextField`：`allowedWritingToolsResultOptions` 属性

**`allowedWritingToolsResultOptions`** 属性决定写作工具可以往框里写回哪几种内容。

## 值

字符串的数组，每个元素是下面之一：

| 取值 | 含义 |
| --- | --- |
| `'plainText'` | 纯文字 |
| `'richText'` | 带样式的文字 |
| `'list'` | 列表 |
| `'table'` | 表格 |
| `'presentationIntent'` | 带段落结构的文字 |

- 可读，可写。读出来是名字的数组。
- 写回读到的值不变。
- 没有变化事件：改它的只有 App 自己的代码。

### 写错时

数组里有一个不认识的名字时，整次赋值不生效，控制台输出一条警告，列出全部可用的值，见[枚举](../enums.md)。

## 示例

```js
const field = new UITextField();
field.allowedWritingToolsResultOptions = ['plainText'];
console.log(field.allowedWritingToolsResultOptions.join(','));
```

**效果**：控制台输出 `plainText`，写作工具只写回纯文字。

## 对应的 iOS API

`UITextField.allowedWritingToolsResultOptions`。位掩码写成名字的数组。

## 参见

- [`writingToolsBehavior`](writingtoolsbehavior.md)
