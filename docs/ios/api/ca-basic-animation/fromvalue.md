---
type: reference
native: CABasicAnimation.fromValue
---

# `CABasicAnimation`：`fromValue` 属性

**`fromValue`** 属性是动画的起点值。

## 值

类型由 [`keyPath`](../ca-property-animation/keypath.md) 决定，见[能做动画的属性](../ca-property-animation.md#能做动画的属性)；或者 `null`。

- 可读，可写。
- 默认值是 `null`。
- 不给时，起点用属性的值。**未在模拟器验证。**
- 读出来的值：数是数；`CGPoint`、`CGSize`、`CGRect`、`CATransform3D` 是对应的结构体；颜色是 [`UIColor`](../ui-color.md)；路径和图片是对象。
- 颜色只接受 `UIColor` 对象（不再解析颜色字符串）。写入的动态色在底层会存成当前时刻的 `CGColor`，读回来是从该 `CGColor` 包装的固定 `UIColor` 快照，规则和[图层上的颜色](../ca-layer.md#图层上的颜色)相同。
- 数值类 `keyPath` 按 `Number()` 转换，转不成有限数时抛 `TypeError`。
- 写 `null` 清掉这个值；写 `undefined` 抛 `TypeError`。

### 写错时

以下情况全部抛 `TypeError`：

- 写入 `undefined`：`fromValue: expected a value or null, got undefined`
- 还没有 `keyPath`：`set keyPath before fromValue; the value's type depends on it`
- `keyPath` 不可做动画：`this keyPath cannot be animated`
- 数值、结构体和 `keyPath` 不对应：例如 `fromValue (position) must be a CGPoint`、`fromValue (opacity) must be a finite number, got …`
- `keyPath` 要颜色，给的不是 `UIColor`（包括字符串和数字）：`fromValue (strokeColor) color needs a UIColor`
- `keyPath` 要路径，给的不是：`fromValue (path) needs a UIBezierPath`
- `keyPath` 要图片，给的不是：`fromValue (contents) needs a UIImage`（若图片没有底层位图，抛 `fromValue (contents): UIImage has no backing CGImage`）

## 示例

```js
const move = CABasicAnimation.animationWithKeyPath('position');
move.fromValue = new CGPoint(30, 80);
move.toValue = new CGPoint(270, 80);
move.duration = 0.6;
console.log(String(move.fromValue));
```

**效果**：加到图层上之后，图层的中心在 0.6 秒里从 (30, 80) 移到 (270, 80)。控制台输出 `CGPoint(30, 80)`。

## 对应的 iOS API

`CABasicAnimation.fromValue`。ObjC 里要包成 `NSNumber`、`NSValue`、`CGColorRef`、`CGPathRef` 的值，这里直接写数、结构体、`UIColor`、`UIBezierPath`。

## 参见

- [`toValue`](tovalue.md)：终点值
- [`byValue`](byvalue.md)：变化量
