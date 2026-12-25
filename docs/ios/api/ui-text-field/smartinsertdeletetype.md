---
type: reference
native: UITextField.smartInsertDeleteType
---

# `UITextField`：`smartInsertDeleteType` 属性

**`smartInsertDeleteType`** 属性决定粘贴和删除时是否自动加减词两边的空格。

## 值

字符串，下面三个之一：

| 取值 | 效果 |
| --- | --- |
| `'default'` | 由系统决定 |
| `'no'` | 不调整空格 |
| `'yes'` | 自动加减空格 |

- 可读，可写。
- 三个取值都能写入并读回。
- 默认值与各取值的行为遵循 Apple 文档。
- 没有变化事件：改它的只有 App 自己的代码。

### 写错时

写入不在取值表里的值：不抛异常，控制台输出一条警告，列出全部可用的值，属性保持原来的值。

```
[Nacre] smartInsertDeleteType has no value "x"; expected one of: …, ignored
```

## 示例

```js
const field = new UITextField();
field.smartInsertDeleteType = 'no';
console.log(field.smartInsertDeleteType);
```

**效果**：控制台输出 `no`，粘贴和删除时不自动调整空格。

## 对应的 iOS API

`UITextField.smartInsertDeleteType`。取值去掉类型前缀、首字母小写：`…TypeNo` 写成 `'no'`。

## 参见

- [`UITextView` 上的同名属性](../ui-text-view/smartinsertdeletetype.md)
