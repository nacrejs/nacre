---
type: reference
native: CALayer.backgroundColor
---

# `CALayer`：`backgroundColor` 属性

**`backgroundColor`** 属性是图层的底色。

## 值

[`UIColor`](../ui-color.md) | `null`。

- 可读，可写。
- 默认值是 `null`，没有底色。
- 写入随深浅色模式变化的颜色（如 `UIColor.labelColor`）时，底层保存那一刻的 `CGColor` 快照，之后切换模式不会自动变化；读回来是从该 `CGColor` 包装的固定 `UIColor` 对象，见[图层上的颜色](../ca-layer.md#图层上的颜色)。
- 视图自己的图层用 `view.backgroundColor`：它直接保存动态 `UIColor`，系统切换模式后自动跟着变。

### 写错时

传入非 `UIColor` 值（如字符串、数字或其他原生对象）直接抛 `TypeError`，详见 [`UIColor`](../ui-color.md#类型校验)。

## 示例

```js
const layer = new CALayer();
layer.backgroundColor = UIColor.systemPinkColor;
console.log(layer.backgroundColor instanceof UIColor);
```

**结果**：控制台输出 `true`。

## 对应的 iOS API

`CALayer.backgroundColor`。ObjC 里写 `color.CGColor`，这里直接写 `UIColor` 对象。

## 参见

- [图层上的颜色](../ca-layer.md#图层上的颜色)
