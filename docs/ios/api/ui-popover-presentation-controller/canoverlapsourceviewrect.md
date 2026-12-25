---
type: reference
native: UIPopoverPresentationController.canOverlapSourceViewRect
---

# `UIPopoverPresentationController`：`canOverlapSourceViewRect` 属性

**`canOverlapSourceViewRect`** 属性表示气泡的内容放不下时，能不能盖住来源。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 内容比可用的地方多时，气泡可以盖住来源，换来更多的地方 |
| `false` | 气泡不盖住来源，放不下的内容要滚动才能看到 |

- 可读，可写。写入不是布尔的值时按真假值转换。
- 底部菜单默认是 `false`，分享面板默认是 `true`。
- 变化时不派发事件：它只有 App 自己能改。

## 示例

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.canOverlapSourceViewRect = true;
  console.log(popover.canOverlapSourceViewRect);
}
```

**结果**：控制台输出 `true`。

## 对应的 iOS API

`UIPopoverPresentationController.canOverlapSourceViewRect`。

## 参见

- [`permittedArrowDirections`](permittedarrowdirections.md)
