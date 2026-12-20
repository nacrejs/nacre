---
type: reference
native: UISheetPresentationController
status: partial
---

# `UISheetPresentationController`

**`UISheetPresentationController`** 表示一个页面以底部抽屉卡片的形式弹出时的配置：可以停靠在哪些高度档位（例如半屏、全屏或自定义高度）、当前停在哪个档位、顶部是否显示拖动抓手条、是否让卡片后面的背景保持不变暗等。

这个对象由系统创建，从页面的 [`sheetPresentationController`](ui-view-controller/sheetpresentationcontroller.md) 拿到。页面的 [`modalPresentationStyle`](ui-view-controller/modalpresentationstyle.md) 是 `'automatic'`（默认）、`'pageSheet'` 或 `'formSheet'` 时才有；设为 `'fullScreen'` 或 `'popover'` 等样式时是 `null`。

**继承关系**：`EventTarget` → `NSObject` → [`UIPresentationController`](ui-presentation-controller.md) → `UISheetPresentationController`

## 构造函数

不能用 `new` 创建。`new UISheetPresentationController()` 抛 `TypeError: Illegal constructor: UISheetPresentationController has no public initializer; read it from a page's sheetPresentationController`。从页面的 [`sheetPresentationController`](ui-view-controller/sheetpresentationcontroller.md) 拿。

## 实例属性

档位和高度：

| 属性 | 说明 |
| --- | --- |
| [`detents`](ui-sheet-presentation-controller/detents.md) | 卡片可以停靠的档位列表（[`UISheetPresentationControllerDetent`](ui-sheet-presentation-controller-detent.md) 数组），从低到高排 |
| [`selectedDetentIdentifier`](ui-sheet-presentation-controller/selecteddetentidentifier.md) | 当前选中的档位编号，或 `null` |
| [`largestUndimmedDetentIdentifier`](ui-sheet-presentation-controller/largestundimmeddetentidentifier.md) | 到哪一档为止后面的背景不变暗，或 `null` |
| [`prefersScrollingExpandsWhenScrolledToEdge`](ui-sheet-presentation-controller/prefersscrollingexpandswhenscrolledtoedge.md) | 卡片里的滚动视图滑到顶后，继续往下拉还是上滑扩展卡片 |

外观和尺寸：

| 属性 | 说明 |
| --- | --- |
| [`prefersGrabberVisible`](ui-sheet-presentation-controller/prefersgrabbervisible.md) | 卡片顶部是否显示拖动抓手条 |
| [`preferredCornerRadius`](ui-sheet-presentation-controller/preferredcornerradius.md) | 卡片顶部的圆角半径（[pt](units.md)），或 `null` 用系统默认 |
| [`sourceView`](ui-sheet-presentation-controller/sourceview.md) | 弹出或收起时的来源视图（在 iPad 等宽屏设备上） |
| [`prefersPageSizing`](ui-sheet-presentation-controller/preferspagesizing.md) | 是否按可读宽度决定页面尺寸（而非 `preferredContentSize`） |
| [`prefersEdgeAttachedInCompactHeight`](ui-sheet-presentation-controller/prefersedgeattachedincompactheight.md) | 横屏紧凑高度下是否贴底呈抽屉样，而不是全屏 |
| [`widthFollowsPreferredContentSizeWhenEdgeAttached`](ui-sheet-presentation-controller/widthfollowspreferredcontentsizewhenedgeattached.md) | 贴底呈抽屉样时宽度是否跟随 `preferredContentSize` |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`invalidateDetents()`](ui-sheet-presentation-controller/invalidatedetents.md) | 通知系统在下一次布局时重新计算自定义档位高度 |
| [`animateChanges()`](ui-sheet-presentation-controller/animatechanges.md) | 在同一个过渡动画里同步修改多个属性 |

## 事件

| 事件 | 什么时候派发 |
| --- | --- |
| [`detentchange`](ui-sheet-presentation-controller/detentchange-event.md) | 用户交互拖动卡片切换了当前档位 |

不能取消：`cancelable` 是 `false`。代码直接改 `selectedDetentIdentifier` 不派发这个事件。

## 示例

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const root = new UIViewController();
  root.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = root;
  win.makeKeyAndVisible();

  const openBtn = UIButton.buttonWithType('system');
  openBtn.setTitle('打开半屏弹窗', { forState: ['normal'] });
  openBtn.frame = new CGRect(80, 200, 200, 44);
  root.view.addSubview(openBtn);

  openBtn.addEventListener('click', () => {
    const modal = new UIViewController();
    modal.view.backgroundColor = UIColor.secondarySystemBackgroundColor;
    const sheet = modal.sheetPresentationController;
    if (sheet) {
      sheet.detents = [
        UISheetPresentationControllerDetent.customDetent({ height: 260, identifier: 'compact' }),
        UISheetPresentationControllerDetent.mediumDetent(),
        UISheetPresentationControllerDetent.largeDetent(),
      ];
      sheet.prefersGrabberVisible = true;
      sheet.largestUndimmedDetentIdentifier = 'compact';
      sheet.addEventListener('detentchange', () => {
        console.log('当前档位:', sheet.selectedDetentIdentifier);
      });
    }
    root.presentViewController(modal, { animated: true });
  });
});
```

**效果**：点击按钮弹出带有拖动抓手条的抽屉卡片，支持停靠在 260 pt、半屏和全屏三档；在 260 pt 档位时背景不变暗。用户拖动切换档位时，控制台打印新档位编号（真实手指拖动切换档位**未在模拟器验证**）。

## 对应的 iOS API

`UISheetPresentationController`。代理回调 `sheetPresentationControllerDidChangeSelectedDetentIdentifier:` 写成 `detentchange` 事件，与页面自己的模态关闭事件共享代理。

## 参见

- [`UIViewController.sheetPresentationController`](ui-view-controller/sheetpresentationcontroller.md)：从页面拿到这个对象
- [`UISheetPresentationControllerDetent`](ui-sheet-presentation-controller-detent.md)：档位（半屏、全屏、自定义高度）
- [`UISheetPresentationControllerDetentResolutionContext`](ui-sheet-presentation-controller-detent-resolution-context.md)：计算动态档位时的上下文
