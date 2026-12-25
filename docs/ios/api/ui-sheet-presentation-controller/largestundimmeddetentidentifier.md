---
type: reference
native: UISheetPresentationController.largestUndimmedDetentIdentifier
---

# `UISheetPresentationController`：`largestUndimmedDetentIdentifier` 属性

**`largestUndimmedDetentIdentifier`** 属性指定到哪一个档位为止，抽屉卡片背后的页面不变暗、并且仍可与用户交互。

## 值

字符串，或者 `null`。默认是 `null`（所有档位背后都变暗并遮挡交互）。

- 可读，可写。
- 写某一个档位的 `identifier` 后，卡片停在这个档位或比它更矮的档位时，背后不变暗。

## 示例

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.detents = [
    UISheetPresentationControllerDetent.mediumDetent(),
    UISheetPresentationControllerDetent.largeDetent(),
  ];
  sheet.largestUndimmedDetentIdentifier = 'com.apple.UIKit.medium';
}
```

**效果**：卡片在半屏高度时背后页面正常可见且可点击；拉到全屏档位时背后才变暗。

## 对应的 iOS API

`UISheetPresentationController.largestUndimmedDetentIdentifier`。

## 参见

- [`detents`](detents.md)
- [`UISheetPresentationControllerDetent.identifier`](../ui-sheet-presentation-controller-detent/identifier.md)
