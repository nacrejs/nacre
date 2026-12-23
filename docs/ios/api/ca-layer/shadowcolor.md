---
type: reference
native: CALayer.shadowColor
---

# `CALayer`：`shadowColor` 属性

**`shadowColor`** 属性是阴影的颜色。

## 值

[`UIColor`](../ui-color.md) | `null`。

- 可读，可写。
- 默认值是不透明的黑色 `UIColor`。
- 只设颜色看不到阴影：[`shadowOpacity`](shadowopacity.md) 默认是 0。
- 写入随深浅色模式变化的颜色（如 `UIColor.labelColor`）时，底层保存那一刻的 `CGColor` 快照，之后切换模式不会自动变化；读回来是从该 `CGColor` 包装的固定 `UIColor` 对象，见[图层上的颜色](../ca-layer.md#图层上的颜色)。

### 写错时

传入非 `UIColor` 值（如字符串、数字或其他原生对象）直接抛 `TypeError`，详见 [`UIColor`](../ui-color.md#类型校验)。

## 示例

```js
const card = new UIView();
card.backgroundColor = UIColor.systemBackgroundColor;
card.layer.shadowColor = UIColor.blackColor;
card.layer.shadowOpacity = 0.25;
```

**效果**：卡片四周出现一片黑色阴影。**阴影的样子未在模拟器验证。**

## 对应的 iOS API

`CALayer.shadowColor`。

## 参见

- [`shadowOpacity`](shadowopacity.md)、[`shadowRadius`](shadowradius.md)、[`shadowOffset`](shadowoffset.md)
