---
type: reference
native: UITextField.smartDashesType
---

# `UITextField`：`smartDashesType` 属性

**`smartDashesType`** 属性决定是否把用户打的连续短横线换成破折号。

## 值

字符串，下面三个之一：

| 取值 | 效果 |
| --- | --- |
| `'default'` | 由系统决定 |
| `'no'` | 不换 |
| `'yes'` | 把连续的短横线换成破折号 |

- 可读，可写。
- 三个取值都能写入并读回。
- 默认值与各取值的行为遵循 Apple 文档。
- 没有变化事件：改它的只有 App 自己的代码。

### 写错时

写入不在取值表里的值：不抛异常，控制台输出一条警告，列出全部可用的值，属性保持原来的值。

```
[Nacre] smartDashesType has no value "x"; expected one of: …, ignored
```

## 示例

```js
const field = new UITextField();
field.smartDashesType = 'no';
console.log(field.smartDashesType);
```

**效果**：控制台输出 `no`，输入连续短横线时不自动替换为破折号。

## 对应的 iOS API

`UITextField.smartDashesType`。取值去掉类型前缀、首字母小写：`…TypeNo` 写成 `'no'`。

## 参见

- [`UITextView` 上的同名属性](../ui-text-view/smartdashestype.md)
