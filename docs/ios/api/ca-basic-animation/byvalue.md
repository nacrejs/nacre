---
type: reference
native: CABasicAnimation.byValue
---

# `CABasicAnimation`：`byValue` 属性

**`byValue`** 属性是动画的变化量。

## 值

类型由 [`keyPath`](../ca-property-animation/keypath.md) 决定，见[能做动画的属性](../ca-property-animation.md#能做动画的属性)；或者 `null`。

- 可读，可写。
- 默认值是 `null`。
- 只给 `fromValue` 和 `byValue` 时，终点是两者之和。只给 `byValue` 时，从属性的值变到属性的值加 `byValue`（只给 `byValue` 动画可以正常运行；`fromValue` + `byValue` 组合的画面表现**未在模拟器验证**）。
- 读出来的值：数是数；`CGPoint`、`CGSize`、`CGRect`、`CATransform3D` 是对应的结构体；颜色是 [`UIColor`](../ui-color.md)；路径和图片是对象。
- 颜色只接受 `UIColor` 对象（不再解析颜色字符串）。写入的动态色在底层会存成当前时刻的 `CGColor`，读回来是从该 `CGColor` 包装的固定 `UIColor` 快照，规则和[图层上的颜色](../ca-layer.md#图层上的颜色)相同。
- 数值类 `keyPath` 按 `Number()` 转换，转不成有限数时抛 `TypeError`。
- 写 `null` 清掉这个值；写 `undefined` 抛 `TypeError`。

### 写错时

以下情况全部抛 `TypeError`：

- 写入 `undefined`：`byValue: expected a value or null, got undefined`
- 还没有 `keyPath`：`set keyPath before byValue; the value's type depends on it`
- `keyPath` 不可做动画：`this keyPath cannot be animated`
- 数值、结构体和 `keyPath` 不对应：例如 `byValue (position) must be a CGPoint`、`byValue (opacity) must be a finite number, got …`
- `keyPath` 要颜色，给的不是 `UIColor`（包括字符串和数字）：`byValue (strokeColor) color needs a UIColor`
- `keyPath` 要路径，给的不是：`byValue (path) needs a UIBezierPath`
- `keyPath` 要图片，给的不是：`byValue (contents) needs a UIImage`（若图片没有底层位图，抛 `byValue (contents): UIImage has no backing CGImage`）

## 示例

```js
const grow = CABasicAnimation.animationWithKeyPath('cornerRadius');
grow.fromValue = 0;
grow.byValue = 10;
grow.duration = 0.4;
console.log(grow.byValue);
```

**效果**：加到图层上之后，圆角在 0.4 秒里从 0 变到 10 pt。控制台输出 `10`。**画面上的表现未在模拟器验证。**

## 对应的 iOS API

`CABasicAnimation.byValue`。ObjC 里要包成 `NSNumber`、`NSValue`、`CGColorRef`、`CGPathRef` 的值，这里直接写数、结构体、`UIColor`、`UIBezierPath`。

## 参见

- [`fromValue`](fromvalue.md)：起点值
- [`toValue`](tovalue.md)：终点值
