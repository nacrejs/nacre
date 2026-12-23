---
type: reference
native: UIView.backgroundColor
---

# `UIView`：`backgroundColor` 属性

**`backgroundColor`** 属性是视图的底色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。
- 默认值是 `null`，表示透明。透明的视图有大小，也能包含子视图，但自己不画任何东西。
- 写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 能带动画，见 [`UIView.animateWithDuration()`](animatewithduration.md)。
- [`UIStackView`](../ui-stack-view.md) 自己不显示，给它设底色看不到。

### 写错时

写入非 `UIColor`（且非 `null`，例如颜色字符串 `'#GGG'` 或 `'systemIndigo'`）：抛 `TypeError`，颜色保持原值，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const card = new UIView();
card.backgroundColor = UIColor.systemIndigoColor;
console.log(card.backgroundColor === UIColor.systemIndigoColor);
card.backgroundColor = null;
console.log(card.backgroundColor);
```

**结果**：依次输出 `true`、`null`。

## 对应的 iOS API

`UIView.backgroundColor`。

## 参见

- [颜色](../ui-color.md)：可用颜色与类型校验
- [`alpha`](alpha.md)
