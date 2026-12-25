---
type: reference
native: "UISheetPresentationControllerDelegate sheetPresentationControllerDidChangeSelectedDetentIdentifier:"
---

# `UISheetPresentationController`：`detentchange` 事件

**`detentchange`** 事件在用户交互拖动抽屉卡片、导致当前停靠档位发生变化时派发。

## 语法

```
sheet.addEventListener('detentchange', (event) => { })
```

## 事件对象

[`Event`](../event.md)。没有额外字段；变化后的档位编号从 `sheet.selectedDetentIdentifier` 读。

不能取消。

## 什么时候派发

- 用户手动把卡片拖到另一个档位后派发。
- 通过代码直接改 [`selectedDetentIdentifier`](selecteddetentidentifier.md) 不会触发这个事件（来自 iOS 的定义）。
- 监听器仍然保持页面的模态关闭事件（[`beforedismiss`](../ui-view-controller/beforedismiss-event.md)、[`dismiss`](../ui-view-controller/dismiss-event.md)、[`dismissattempt`](../ui-view-controller/dismissattempt-event.md)）正常派发，互不覆盖。
- 回调不是在变化的那一刻同步执行，而是稍后执行，见[运行时怎么工作](../how-it-works.md)。

## 示例

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.addEventListener('detentchange', () => {
    console.log('选中档位变更为:', sheet.selectedDetentIdentifier);
  });
}
```

**效果**：用户拖动切换档位后，输出最新的 `selectedDetentIdentifier`。

## 对应的 iOS API

`UISheetPresentationControllerDelegate` 的 `sheetPresentationControllerDidChangeSelectedDetentIdentifier:`。不用设 `delegate`，监听这个事件就行。

## 参见

- [`selectedDetentIdentifier`](selecteddetentidentifier.md)
- [`detents`](detents.md)
