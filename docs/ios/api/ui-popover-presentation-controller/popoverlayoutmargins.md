---
type: reference
native: UIPopoverPresentationController.popoverLayoutMargins
---

# `UIPopoverPresentationController`：`popoverLayoutMargins` 属性

**`popoverLayoutMargins`** 属性是气泡离屏幕四条边至少多远。

## 值

[`UIEdgeInsets`](../ui-edge-insets.md)，四个字段的单位都是 [pt](../units.md)。

- 可读，可写。写入时也收带 `top`、`left`、`bottom`、`right` 四个字段的普通对象，读出来总是 `UIEdgeInsets`。
- 默认值由系统给。
- 状态栏的位置系统总会让开，不用算进去。
- 变化时不派发事件：它只有 App 自己能改。

### 写错时

- 给的不是对象：抛 `TypeError: popoverLayoutMargins needs an object with all of: top, left, bottom, right`。
- 缺字段，或者字段不是有限数：抛 `TypeError: popoverLayoutMargins is missing left, or it is not a finite number`（报错里是第一个有问题的字段）。

值保持不变。

## 示例

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.popoverLayoutMargins = new UIEdgeInsets(20, 20, 20, 20);
  console.log(popover.popoverLayoutMargins.top);
}
```

**结果**：控制台输出 `20`。

## 对应的 iOS API

`UIPopoverPresentationController.popoverLayoutMargins`。

## 参见

- [`UIEdgeInsets`](../ui-edge-insets.md)
