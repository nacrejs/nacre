---
type: reference
native: UIPopoverPresentationController
status: partial
---

# `UIPopoverPresentationController`

**`UIPopoverPresentationController`** 表示一个页面以气泡的形式弹出时的配置：从哪里弹出、箭头可以朝哪几个方向、弹出时气泡外面哪些视图还能点。气泡是一块浮在当前界面上的区域，通常带一个指向来源的小三角，这个小三角叫箭头。

iPhone 上，[底部菜单](ui-alert-controller.md#两种样式)和[分享面板](ui-activity-view-controller.md)都以气泡的形式弹出。给了来源，它们就从来源弹出；没给，底部菜单出现在屏幕正中，分享面板出现在屏幕底部。要让菜单从用户点的那个按钮弹出，在弹出之前把那个按钮写进 [`sourceView`](ui-popover-presentation-controller/sourceview.md)；按钮在导航条上，写进 [`sourceItem`](ui-popover-presentation-controller/sourceitem.md)。

这个对象由系统创建，从页面的 [`popoverPresentationController`](ui-view-controller/popoverpresentationcontroller.md) 拿到。页面的 [`modalPresentationStyle`](ui-view-controller/modalpresentationstyle.md) 是 `'popover'` 时才有；底部菜单和分享面板一创建就是这个样式。

> **注意**：下面写的效果是在 iPhone 上用 iOS 27.2 实测的。iOS 26 上**未验证**。

**继承关系**：`EventTarget` → `NSObject` → [`UIPresentationController`](ui-presentation-controller.md) → `UIPopoverPresentationController`

怎么让菜单从按钮弹出，见指南[弹出提示框和菜单](../guides/alerts.md#从按钮弹出菜单)。

## 构造函数

不能用 `new` 创建。`new UIPopoverPresentationController()` 抛 `TypeError: Illegal constructor: UIPopoverPresentationController has no public initializer; read it from a page's popoverPresentationController`。从页面的 [`popoverPresentationController`](ui-view-controller/popoverpresentationcontroller.md) 拿。

## 实例属性

从哪里弹出：

| 属性 | 说明 |
| --- | --- |
| [`sourceView`](ui-popover-presentation-controller/sourceview.md) | 从这个视图弹出 |
| [`sourceRect`](ui-popover-presentation-controller/sourcerect.md) | 指向 `sourceView` 里的哪一块 |
| [`sourceItem`](ui-popover-presentation-controller/sourceitem.md) | 从这一项弹出：导航条上的按钮、标签栏的项、视图或布局参考线 |

怎么摆放：

| 属性 | 说明 |
| --- | --- |
| [`permittedArrowDirections`](ui-popover-presentation-controller/permittedarrowdirections.md) | 箭头可以朝哪几个方向 |
| [`canOverlapSourceViewRect`](ui-popover-presentation-controller/canoverlapsourceviewrect.md) | 内容放不下时，气泡能不能盖住来源 |
| [`popoverLayoutMargins`](ui-popover-presentation-controller/popoverlayoutmargins.md) | 气泡离屏幕边缘至少多远 |
| [`passthroughViews`](ui-popover-presentation-controller/passthroughviews.md) | 弹出时，气泡外面还能点的视图 |
| [`backgroundColor`](ui-popover-presentation-controller/backgroundcolor.md) | 气泡的底色 |

这些属性都只有 App 自己能改，变化时不派发事件。在弹出之前写好。

## 有没有来源，样子不一样

| | 底部菜单 | 分享面板 |
| --- | --- | --- |
| 没给来源 | 在屏幕正中，背景变暗，位置、大小和提示框一样。取消样式的按钮显示在最下面 | 在屏幕底部 |
| `sourceView` 是一个按钮 | 在按钮旁边，箭头指着按钮。带动画弹出时在按钮上面，放不下换到下面或旁边；不带动画弹出时由系统挑上面还是下面，两种都实测到过。**取消样式的按钮不显示**，背景不变暗 | 只认贴着屏幕底边的按钮，在它正上方。别的位置的视图系统不用，读回 `null`，面板照常在底部 |
| `sourceItem` 是导航条上的按钮 | 没有箭头，菜单从那个按钮展开，盖住它 | 在屏幕顶部，盖住那个按钮 |

分享面板在 iPhone 上只认两种来源：导航条上的按钮，和按钮底边离[安全区](ui-view.md#安全区)底边 40 pt 以内的视图（实测 80 pt 的不认）。写了别的来源，系统当场把它丢掉，[`sourceView`](ui-popover-presentation-controller/sourceview.md) 读回 `null`。

## 示例

### 让菜单从按钮弹出

从空白 App 开始，在页面正中放一个按钮。点它，菜单从这个按钮弹出。

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const more = UIButton.buttonWithType('system');
  more.setTitle('更多', { forState: ['normal'] });
  more.frame = new CGRect(140, 400, 100, 44);
  page.view.addSubview(more);

  more.addEventListener('click', () => {
    const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
    sheet.addAction(UIAlertAction.actionWithTitle('编辑', { style: 'default' }));
    sheet.addAction(UIAlertAction.actionWithTitle('删除', { style: 'destructive' }));
    sheet.addAction(UIAlertAction.actionWithTitle('取消', { style: 'cancel' }));
    const popover = sheet.popoverPresentationController;
    if (popover) popover.sourceView = more;
    page.presentViewController(sheet, { animated: true });
  });
});
```

**效果**

- 页面中间有一个按钮「更多」。
- 点它，菜单出现在按钮正上方，一个小箭头指着按钮。菜单里是「编辑」和红色的「删除」，没有「取消」。
- 不写 `popover.sourceView = more` 这一行，菜单出现在屏幕正中，带「取消」。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `vc.popoverPresentationController` | `vc.popoverPresentationController` |
| `popover.sourceView = button` | `popover.sourceView = button` |
| `popover.sourceRect = CGRectMake(0, 0, 10, 10)` | `popover.sourceRect = new CGRect(0, 0, 10, 10)` |
| `popover.sourceRect = CGRectNull` | `popover.sourceRect = null` |
| `popover.sourceItem = barButtonItem` | `popover.sourceItem = barButtonItem` |
| `popover.permittedArrowDirections = UIPopoverArrowDirectionUp \| UIPopoverArrowDirectionDown` | `popover.permittedArrowDirections = ['up', 'down']` |
| `popover.permittedArrowDirections = UIPopoverArrowDirectionAny` | `popover.permittedArrowDirections = ['up', 'down', 'left', 'right']` |
| `popover.passthroughViews = @[toolbar]` | `popover.passthroughViews = [toolbar]` |

## 参见

- [弹出提示框和菜单](../guides/alerts.md#从按钮弹出菜单)：让底部菜单从按钮弹出
- [`UIViewController.popoverPresentationController`](ui-view-controller/popoverpresentationcontroller.md)：从哪里拿到这个对象
- [`UIAlertController`](ui-alert-controller.md)：底部菜单
- [`UIActivityViewController`](ui-activity-view-controller.md)：分享面板
