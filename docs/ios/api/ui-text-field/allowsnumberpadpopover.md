---
type: reference
native: UITextField.allowsNumberPadPopover
---

# `UITextField`：`allowsNumberPadPopover` 属性

**`allowsNumberPadPopover`** 属性表示数字键盘是否可以用浮在输入框旁边的小面板显示（iOS 26 起；低于 iOS 26 时属性为 `undefined`）。

## 值

布尔。

- 可读，可写。
- Apple 的文档里这个属性用于 iPad；Nacre 只支持 iPhone。
- 写别的类型的值时按真假转成布尔：`0` 是 `false`，`'false'` 是 `true`。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const field = new UITextField();
field.allowsNumberPadPopover = false;
console.log(field.allowsNumberPadPopover);
```

**结果**：输出 `false`。

## 对应的 iOS API

`UITextField.allowsNumberPadPopover`（iOS 26 起）。

## 参见

- [`keyboardType`](keyboardtype.md)
