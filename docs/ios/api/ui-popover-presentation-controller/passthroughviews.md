---
type: reference
native: UIPopoverPresentationController.passthroughViews
---

# `UIPopoverPresentationController`：`passthroughViews` 属性

**`passthroughViews`** 属性是气泡弹出时，气泡外面还能点的视图。

## 值

[`UIView`](../ui-view.md) 的数组。

- 可读，可写。写入时也收 `null`，和空数组一样。
- 默认值是空数组：气泡弹出时，点气泡外面任何地方都是关掉气泡。
- 写进去的视图在气泡弹出时照常响应点击，点它们不会关掉气泡。
- 读出来的数组里是写进去的那些视图，顺序不变。
- 变化时不派发事件：它只有 App 自己能改。

### 写错时

- 给的不是数组也不是 `null`：抛 `TypeError: passthroughViews must be an array of UIView or null, got an object`。
- 数组里有不是视图的：抛 `TypeError: passthroughViews needs an array of UIView`。

值保持不变。

## 示例

```js
const toolbar = new UIView();
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.passthroughViews = [toolbar];
  console.log(popover.passthroughViews.length);
}
```

**结果**：控制台输出 `1`。

## 对应的 iOS API

`UIPopoverPresentationController.passthroughViews`。`nil` 读出来是空数组。

## 参见

- [`UIPopoverPresentationController`](../ui-popover-presentation-controller.md)
