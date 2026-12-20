---
type: reference
native: UIPopoverPresentationController.backgroundColor
---

# `UIPopoverPresentationController`：`backgroundColor` 属性

**`backgroundColor`** 属性是气泡的底色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 默认值是 `null`：系统的底色。
- 气泡里的内容有自己的底色时，看不到这个颜色。底部菜单和分享面板上的效果**未验证**。
- 变化时不派发事件：它只有 App 自己能改。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，属性保持原来的值，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.backgroundColor = UIColor.systemIndigoColor;
  console.log(popover.backgroundColor === UIColor.systemIndigoColor);
}
```

**结果**：控制台输出 `true`。

## 对应的 iOS API

`UIPopoverPresentationController.backgroundColor`。

## 参见

- [颜色](../ui-color.md)
