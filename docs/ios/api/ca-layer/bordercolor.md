---
type: reference
native: CALayer.borderColor
---

# `CALayer`：`borderColor` 属性

**`borderColor`** 属性是边框的颜色。

## 值

[`UIColor`](../ui-color.md) | `null`。

- 可读，可写。
- 默认值是不透明的黑色 `UIColor`。
- 写入随深浅色模式变化的颜色（如 `UIColor.labelColor`）时，底层保存那一刻的 `CGColor` 快照，之后切换模式不会自动变化；读回来是从该 `CGColor` 包装的新 `UIColor` 对象，见[图层上的颜色](../ca-layer.md#图层上的颜色)。
- 跟着深浅色变需要在 `traitchange` 里重新写，见指南[用图层画圆角、阴影、渐变和形状](../../guides/layers.md#切换深浅色后更新图层的颜色)。

### 写错时

传入非 `UIColor` 值（如字符串、数字或其他原生对象）直接抛 `TypeError`，详见 [`UIColor`](../ui-color.md#类型校验)。

## 示例

```js
const view = new UIView();
view.layer.borderWidth = 1;
view.layer.borderColor = UIColor.labelColor;
console.log(view.layer.borderColor instanceof UIColor);
```

**结果**：控制台输出 `true`（验收用例验证过）。

## 对应的 iOS API

`CALayer.borderColor`。ObjC 里写 `UIColor.systemBlueColor.CGColor`，这里直接写 `UIColor.systemBlueColor`。

## 参见

- [`borderWidth`](borderwidth.md)
- [图层上的颜色](../ca-layer.md#图层上的颜色)
