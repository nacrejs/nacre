---
type: reference
native: UIPopoverPresentationController.sourceItem
---

# `UIPopoverPresentationController`：`sourceItem` 属性

**`sourceItem`** 属性是页面从哪一项弹出。导航条上的按钮只能写在这里。

## 值

[`UIBarButtonItem`](../ui-bar-button-item.md)、[`UITabBarItem`](../ui-tab-bar-item.md)、[`UIView`](../ui-view.md)、[`UILayoutGuide`](../ui-layout-guide.md)，或者 `null`。

- 可读，可写。
- 默认值是 `null`：没有来源。
- 写导航条上的按钮：气泡没有箭头，从那个按钮展开，盖住它。底部菜单和分享面板都是这样。写过之后，[`permittedArrowDirections`](permittedarrowdirections.md) 变成空数组，之后再写不生效，把 `sourceItem` 清掉也一样。
- 写视图：和写进 [`sourceView`](sourceview.md) 的效果一样，气泡在视图旁边，箭头指着它。
- 分享面板丢掉它不用的来源，读回 `null`，规则和 [`sourceView`](sourceview.md) 一样。
- 变化时不派发事件：系统只在写入的那一刻丢掉来源，其余时候它只有 App 自己能改。

### 写错时

- 给的不是原生对象：抛 `TypeError: sourceItem needs a native object or null, got "更多"`。
- 给的是原生对象，但不是上面四种：抛 `TypeError: sourceItem needs a UIBarButtonItem, UITabBarItem, UIView, UILayoutGuide or null`。

值保持不变。

## 示例

```js
const page = new UIViewController();
const share = new UIBarButtonItem({ title: '分享' });
page.navigationItem.rightBarButtonItems = [share];

share.addEventListener('click', () => {
  const sheet = new UIActivityViewController(['看看这个']);
  const popover = sheet.popoverPresentationController;
  if (popover) popover.sourceItem = share;
  page.presentViewController(sheet, { animated: true });
});
```

**效果**：`page` 在导航控制器里时，点导航条右边的「分享」，分享面板从屏幕顶部展开，盖住这个按钮。

## 对应的 iOS API

`UIPopoverPresentationController.sourceItem`。已经废弃的 `barButtonItem` 没有提供，用 `sourceItem`。

## 参见

- [`sourceView`](sourceview.md)：从视图弹出
- [`UIBarButtonItem`](../ui-bar-button-item.md)：导航条上的按钮
