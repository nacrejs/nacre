---
type: reference
native: UITextField.textColor
---

# `UITextField`：`textColor` 属性

**`textColor`** 属性是框里文字的颜色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 默认值是 `UIColor.labelColor`。
- 没有变化事件：改它的只有 App 自己的代码。

### 写错时

写入非 `UIColor`（且非 `null`，例如颜色字符串）：抛 `TypeError`，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const field = new UITextField();
field.textColor = UIColor.systemBlueColor;
```

**效果**：框里的文字显示为设定的颜色。

## 对应的 iOS API

`UITextField.textColor`。

## 参见

- [颜色](../ui-color.md)
- [`font`](font.md)
