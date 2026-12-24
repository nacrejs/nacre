---
type: reference
native: CAGradientLayer.colors
---

# `CAGradientLayer`：`colors` 属性

**`colors`** 属性是渐变依次经过的颜色。

## 值

[`UIColor`](../ui-color.md) 的数组，或者 `null`。

- 可读，可写。
- 默认值是 `null`。
- 至少要有两个颜色。只有一个、`[]` 或者 `null` 时不会崩溃或抛错（已验证）；是否不画渐变**未在模拟器验证**。
- 不设 [`locations`](locations.md) 时颜色均匀分布。
- 随深浅色模式变化的颜色在写入那一刻按图层所属视图当时的模式换算成 `CGColor` 快照保存，之后切换模式不会变；读回来是从该 `CGColor` 包装的固定 `UIColor` 对象数组（不是原来的动态 `UIColor` 引用）。见[图层上的颜色](../ca-layer.md#图层上的颜色)。

### 写错时

- 写的不是数组（也不是 `null`）抛 `TypeError`。
- 数组里只要有一项不是 `UIColor`（例如字符串、`null` 或数字），直接抛 `TypeError`，整次赋值不生效，原来的渐变不变，详见 [`UIColor`](../ui-color.md#类型校验)。

## 示例

```js
const gradient = new CAGradientLayer();
gradient.colors = [UIColor.systemIndigoColor, UIColor.systemPinkColor];
console.log(gradient.colors?.length, gradient.colors?.[0] instanceof UIColor);
```

**结果**：控制台输出 `2 true`。显示出来从顶部的靛蓝色均匀过渡到底部的粉红色。

## 对应的 iOS API

`CAGradientLayer.colors`。ObjC 里是 `CGColor` 的数组，这里直接写 `UIColor` 的数组。

## 参见

- [`locations`](locations.md)
- [`UIColor`](../ui-color.md)
