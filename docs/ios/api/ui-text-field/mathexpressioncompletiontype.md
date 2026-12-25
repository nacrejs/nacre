---
type: reference
native: UITextField.mathExpressionCompletionType
---

# `UITextField`：`mathExpressionCompletionType` 属性

**`mathExpressionCompletionType`** 属性决定用户打出一个算式和等号时，是否自动给出结果。

## 值

字符串，下面三个之一：

| 取值 | 效果 |
| --- | --- |
| `'default'` | 由系统决定 |
| `'no'` | 不给 |
| `'yes'` | 自动给出结果 |

- 可读，可写。
- 写回原值读到的不变。
- 没有变化事件：改它的只有 App 自己的代码。

### 写错时

写入不在取值表里的值：不抛异常，控制台输出一条警告，列出全部可用的值，属性保持原来的值。

```
[Nacre] mathExpressionCompletionType has no value "x"; expected one of: …, ignored
```

## 示例

```js
const field = new UITextField();
field.mathExpressionCompletionType = 'no';
console.log(field.mathExpressionCompletionType);
```

**效果**：控制台输出 `no`，不自动给出算式结果。

## 对应的 iOS API

`UITextField.mathExpressionCompletionType`。取值去掉类型前缀、首字母小写：`…TypeNo` 写成 `'no'`。

## 参见

- [`UITextView` 上的同名属性](../ui-text-view/mathexpressioncompletiontype.md)
