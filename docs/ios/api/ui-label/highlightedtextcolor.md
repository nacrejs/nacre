---
type: reference
native: UILabel.highlightedTextColor
---

# `UILabel`：`highlightedTextColor` 属性

**`highlightedTextColor`** 属性是标签处于高亮状态时的文字颜色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。
- 默认值是 `null`，表示高亮时颜色不变。
- 写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 只在 [`isHighlighted`](ishighlighted.md) 是 `true` 时起作用。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，颜色保持原值，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const label = new UILabel();
label.highlightedTextColor = UIColor.systemYellowColor;
console.log(label.highlightedTextColor === UIColor.systemYellowColor);
```

**结果**：控制台输出 `true`。

## 对应的 iOS API

`UILabel.highlightedTextColor`。

## 参见

- [`isHighlighted`](ishighlighted.md)
- [`textColor`](textcolor.md)
