---
type: reference
native: UIView.contentScaleFactor
---

# `UIView`：`contentScaleFactor` 属性

**`contentScaleFactor`** 属性是视图的内容按几倍像素绘制：1 pt 对应几个像素。

## 值

数，比例，没有单位。

- 可读，可写。
- 新建的普通 `UIView` 默认是 `1`；`UILabel` 等文本/系统控件会按屏幕倍数设好（如 iPhone 上是 `3`）。
- 写入时按 `Number()` 转换，转不出有限的数时抛 `TypeError: contentScaleFactor must be a finite number, got …`。
- 读出来的类型、写入其他值（如 `2`）再读回相等已在验收用例里核对过；普通视图不重写 `draw(_:)` 时视觉无变化。

## 示例

```js
const view = new UIView();
console.log(view.contentScaleFactor);
```

**结果**：新建普通 `UIView` 输出 `1`（`UILabel` 等控件输出屏幕倍数，如 `3`）。

## 对应的 iOS API

`UIView.contentScaleFactor`。

## 参见

- [单位](../units.md)：pt 和像素
- [`traitCollection`](traitcollection.md)：`displayScale`
