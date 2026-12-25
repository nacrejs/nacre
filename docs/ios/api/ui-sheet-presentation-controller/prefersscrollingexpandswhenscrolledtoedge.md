---
type: reference
native: UISheetPresentationController.prefersScrollingExpandsWhenScrolledToEdge
---

# `UISheetPresentationController`：`prefersScrollingExpandsWhenScrolledToEdge` 属性

**`prefersScrollingExpandsWhenScrolledToEdge`** 属性控制在抽屉卡片内有可滚动视图且已滚动到顶部边界时，继续上滑手势是把卡片拉高到更大档位，还是直接做滚动视图边缘回弹。

## 值

布尔值，默认 `true`。可读，可写。

## 示例

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.prefersScrollingExpandsWhenScrolledToEdge = false;
}
```

**效果**：卡片内部的列表拉到边缘后不顺带拉大卡片高度；要切换卡片高度只能拖动顶部或抓手区域。

## 对应的 iOS API

`UISheetPresentationController.prefersScrollingExpandsWhenScrolledToEdge`。

## 参见

- [`detents`](detents.md)
- [`UIScrollView`](../ui-scroll-view.md)
