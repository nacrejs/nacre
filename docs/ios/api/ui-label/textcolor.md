---
type: reference
native: UILabel.textColor
---

# `UILabel`：`textColor` 属性

**`textColor`** 属性是标签文字的颜色。

## 值

[`UIColor`](../ui-color.md) 对象，或者写入 `null`。

- 可读，可写。
- 默认值是语义色 `UIColor.labelColor`：浅色模式下是黑色，深色模式下是白色，自动切换。
- 写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象。
- 写 `null` 恢复默认值（**未在模拟器验证**）。读出来不会是 `null`。
- 系统色和语义色（`UIColor.systemRedColor`、`UIColor.labelColor` 这类）随深色模式自动变化。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，颜色保持原值，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const label = new UILabel();
label.text = '警告';
label.textColor = UIColor.systemRedColor;
```

**效果**：文字变成红色。

```js
const label = new UILabel();
label.textColor = UIColor.systemBlueColor;
console.log(label.textColor === UIColor.systemBlueColor);
```

**结果**：控制台输出 `true`。

## 对应的 iOS API

`UILabel.textColor`。

## 参见

- [`UIColor`](../ui-color.md)：可用颜色与类型校验
- [`highlightedTextColor`](highlightedtextcolor.md)：高亮时的文字颜色
