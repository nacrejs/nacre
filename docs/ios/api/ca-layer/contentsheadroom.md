---
type: reference
native: CALayer.contentsHeadroom
---

# `CALayer`：`contentsHeadroom` 属性

**`contentsHeadroom`** 属性指定图层内容（例如 HDR 图片）可用的动态范围余量。

## 值

`number | undefined`（iOS 26.0 起可用，较低版本返回 `undefined`）。

- 可读，可写。
- iOS 26.0 及以上系统上读到的是数值（在验收用例中验证过可用且不为 `undefined`；具体默认值与画面上的 HDR 效果**未在模拟器验证**）。
- 低于 iOS 26.0 的系统上读取为 `undefined`。

### 写错时

在 iOS 26.0 及以上系统上写入的值按 `Number()` 转成数，转不成有限数时抛 `TypeError`。

## 示例

```js
const layer = new CALayer();
if (layer.contentsHeadroom !== undefined) {
  layer.contentsHeadroom = 2;
  console.log(layer.contentsHeadroom);
}
```

**结果**：在 iOS 26.0 及以上系统上输出 `2`（**未在模拟器验证**）。

## 对应的 iOS API

`CALayer.contentsHeadroom`（iOS 26.0+）。

## 参见

- [`contents`](contents.md)
- [`UIColor`](../ui-color.md)：`linearExposure`、`standardDynamicRangeColor`
