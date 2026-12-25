---
type: reference
native: UITextView.smartQuotesType
---

# `UITextView`：`smartQuotesType` 属性

**`smartQuotesType`** 属性决定是否把用户打的直引号换成弯引号。

## 值

字符串，下面三个之一：

| 取值 | 效果 |
| --- | --- |
| `'default'` | 由系统决定 |
| `'no'` | 不换 |
| `'yes'` | 把直引号换成弯引号 |

- 可读，可写。
- 没有变化事件：改它的只有 App 自己的代码。

### 写错时

写入不在取值表里的值：不抛异常，控制台输出一条警告，列出全部可用的值，属性保持原来的值。

```
[Nacre] smartQuotesType has no value "x"; expected one of: …, ignored
```

## 示例

```js
const input = new UITextView();
input.smartQuotesType = 'no';
console.log(input.smartQuotesType);
```

**效果**：控制台输出 `no`，不替换直引号。

## 对应的 iOS API

`UITextView.smartQuotesType`。取值去掉类型前缀、首字母小写：`…TypeNo` 写成 `'no'`。

## 参见

- [`UITextField` 上的同名属性](../ui-text-field/smartquotestype.md)
