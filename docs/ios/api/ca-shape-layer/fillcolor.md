---
type: reference
native: CAShapeLayer.fillColor
---

# `CAShapeLayer`：`fillColor` 属性

**`fillColor`** 属性是填充路径围出的区域用的颜色。

## 值

[`UIColor`](../ui-color.md) | `null`。

- 可读，可写。
- **默认值是不透明的黑色 `UIColor`。** 只要线条时必须设成 `null`，不然路径围出的区域被填成黑色。
- `null` 是不填充。
- 没有闭合的路径也会被填充：填充时按起点和终点连起来算。
- 写入随深浅色模式变化的颜色时，底层保存那一刻的 `CGColor` 快照，之后切换模式不会自动变化；读回来是从该 `CGColor` 包装的固定 `UIColor` 对象，见[图层上的颜色](../ca-layer.md#图层上的颜色)。

### 写错时

传入非 `UIColor` 值（如字符串、数字或其他原生对象）直接抛 `TypeError`，详见 [`UIColor`](../ui-color.md#类型校验)。

## 示例

```js
const shape = new CAShapeLayer();
shape.path = UIBezierPath.bezierPathWithRect(new CGRect(20, 20, 260, 120));
shape.fillColor = UIColor.systemOrangeColor;
```

**效果**：一个填成橙色的 260 × 120 pt 矩形。

## 对应的 iOS API

`CAShapeLayer.fillColor`。ObjC 里写 `color.CGColor`；透明清掉时写 `null`。

## 参见

- [`fillRule`](fillrule.md)
- [`strokeColor`](strokecolor.md)
