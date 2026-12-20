---
type: reference
native: UIActivityIndicatorView.color
---

# `UIActivityIndicatorView`：`color` 属性

**`color`** 属性表示转圈的颜色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。
- 默认值是 `UIColor.secondaryLabelColor`，一种随深浅色模式变化的灰色。
- 写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象（按原生行为，写 `null` 会恢复默认颜色，读回 `UIColor.secondaryLabelColor`）。
- 换样式不改颜色。
- 没有变化事件。只有 App 自己的代码会改它。
- 颜色在屏幕上的样子**未在模拟器验证**。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const spinner = new UIActivityIndicatorView();
spinner.color = UIColor.systemRedColor;
console.log(spinner.color === UIColor.systemRedColor);
spinner.color = null;
console.log(spinner.color === UIColor.secondaryLabelColor);
```

**结果**：先输出 `true`，转圈是红色。写 `null` 之后输出 `true`，转圈变回默认的灰色。

在深色的底上要白色的转圈，写 `spinner.color = UIColor.whiteColor`。

## 对应的 iOS API

`UIActivityIndicatorView.color`。

## 参见

- [颜色](../ui-color.md)：可用颜色与类型校验
