---
type: reference
native: CAShapeLayer.strokeColor
---

# `CAShapeLayer`：`strokeColor` 属性

**`strokeColor`** 属性是线的颜色。

## 值

[`UIColor`](../ui-color.md) | `null`。

- 可读，可写。
- **默认值是 `null`，不描边。** 只设 `lineWidth` 不设颜色，看不到线。
- 写入随深浅色模式变化的颜色时，底层保存那一刻的 `CGColor` 快照，之后切换模式不会自动变化；读回来是从该 `CGColor` 包装的固定 `UIColor` 对象，见[图层上的颜色](../ca-layer.md#图层上的颜色)。

### 写错时

传入非 `UIColor` 值（如字符串、数字或其他原生对象）直接抛 `TypeError`，详见 [`UIColor`](../ui-color.md#类型校验)。

## 示例

```js
const shape = new CAShapeLayer();
shape.path = UIBezierPath.bezierPathWithRect(new CGRect(20, 20, 260, 120));
shape.fillColor = null;
shape.strokeColor = UIColor.systemBlueColor;
```

**效果**：一个蓝色线框的矩形，线宽 1 pt。

## 对应的 iOS API

`CAShapeLayer.strokeColor`。

## 参见

- [`lineWidth`](linewidth.md)
- [`fillColor`](fillcolor.md)
