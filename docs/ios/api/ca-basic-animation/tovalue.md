---
type: reference
native: CABasicAnimation.toValue
---

# `CABasicAnimation`：`toValue` 属性

**`toValue`** 属性是动画的终点值。

## 值

类型由 [`keyPath`](../ca-property-animation/keypath.md) 决定，见[能做动画的属性](../ca-property-animation.md#能做动画的属性)；或者 `null`。

- 可读，可写。
- 默认值是 `null`。
- 不给时，终点用属性的值（**未在模拟器验证**）；只给 `fromValue` 和 `byValue` 时，终点是两者之和（**未在模拟器验证**）。只给 `toValue` 时可以正常运行。
- 读出来的值：数是数；`CGPoint`、`CGSize`、`CGRect`、`CATransform3D` 是对应的结构体；颜色是 [`UIColor`](../ui-color.md)；路径和图片是对象。
- 颜色只接受 `UIColor` 对象（不再解析颜色字符串）。写入的动态色在底层会存成当前时刻的 `CGColor`，读回来是从该 `CGColor` 包装的固定 `UIColor` 快照，规则和[图层上的颜色](../ca-layer.md#图层上的颜色)相同。
- 数值类 `keyPath` 按 `Number()` 转换，转不成有限数时抛 `TypeError`。
- 写 `null` 清掉这个值；写 `undefined` 抛 `TypeError`。

### 写错时

以下情况全部抛 `TypeError`：

- 写入 `undefined`：`toValue: expected a value or null, got undefined`
- 还没有 `keyPath`：`set keyPath before toValue; the value's type depends on it`
- `keyPath` 不可做动画：`this keyPath cannot be animated`
- 数值、结构体和 `keyPath` 不对应：例如 `toValue (position) must be a CGPoint`、`toValue (opacity) must be a finite number, got …`
- `keyPath` 要颜色，给的不是 `UIColor`（包括字符串和数字）：`toValue (strokeColor) color needs a UIColor`
- `keyPath` 要路径，给的不是：`toValue (path) needs a UIBezierPath`
- `keyPath` 要图片，给的不是：`toValue (contents) needs a UIImage`（若图片没有底层位图，抛 `toValue (contents): UIImage has no backing CGImage`）

## 示例

```js
const stroke = CABasicAnimation.animationWithKeyPath('strokeColor');
stroke.fromValue = UIColor.systemBlueColor;
stroke.toValue = UIColor.systemPinkColor;
stroke.duration = 1;
console.log(stroke.toValue instanceof UIColor);
```

**效果**：加到形状图层上之后，描边颜色在 1 秒里从蓝色渐变到粉红色（**画面上的表现未在模拟器验证**）。控制台输出 `true`：读回来是固定色的 `UIColor` 快照。

## 对应的 iOS API

`CABasicAnimation.toValue`。ObjC 里要包成 `NSNumber`、`NSValue`、`CGColorRef`、`CGPathRef` 的值，这里直接写数、结构体、`UIColor`、`UIBezierPath`。

## 参见

- [`fromValue`](fromvalue.md)：起点值
- [`byValue`](byvalue.md)：变化量
- [`UIColor`](../ui-color.md)：颜色对象与用法
