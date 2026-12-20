---
type: reference
native: UIPopoverPresentationController
status: partial
---

# `UIPopoverPresentationController`

**`UIPopoverPresentationController`** represents the configuration for presenting a view controller as a popover: where it pops out from, which directions its arrow can point, and which views outside the popover can still be tapped while it is shown. A popover is an area floating over the current UI, usually with a small triangle pointing at its source; that triangle is called the arrow.

On iPhone, [bottom menus](ui-alert-controller.md#the-two-styles) and [share sheets](ui-activity-view-controller.md) are both presented as popovers. Given a source, they pop out from it; without one, a bottom menu appears in the middle of the screen and a share sheet appears at the bottom of the screen. To make a menu pop out from the button the user tapped, write that button into [`sourceView`](ui-popover-presentation-controller/sourceview.md) before presenting; if the button is on the navigation bar, write it into [`sourceItem`](ui-popover-presentation-controller/sourceitem.md).

This object is created by the system; get it from the view controller's [`popoverPresentationController`](ui-view-controller/popoverpresentationcontroller.md). It exists only when the view controller's [`modalPresentationStyle`](ui-view-controller/modalpresentationstyle.md) is `'popover'`; bottom menus and share sheets have this style from the moment they are created.

> **Note:** the effects described below were tested on iPhone with iOS 27.2. On iOS 26 they are **not verified**.

**Inheritance**: `EventTarget` → `NSObject` → [`UIPresentationController`](ui-presentation-controller.md) → `UIPopoverPresentationController`

For how to make a menu pop out from a button, see the guide [Showing alerts and menus](../guides/alerts.md#pop-a-menu-out-of-a-button).

## Constructor

Can't be created with `new`. `new UIPopoverPresentationController()` throws `TypeError: Illegal constructor: UIPopoverPresentationController has no public initializer; read it from a page's popoverPresentationController`. Get it from the view controller's [`popoverPresentationController`](ui-view-controller/popoverpresentationcontroller.md).

## Instance properties

Where it pops out from:

| Property | Description |
| --- | --- |
| [`sourceView`](ui-popover-presentation-controller/sourceview.md) | Pops out from this view |
| [`sourceRect`](ui-popover-presentation-controller/sourcerect.md) | Which part of `sourceView` it points at |
| [`sourceItem`](ui-popover-presentation-controller/sourceitem.md) | Pops out from this item: a navigation bar button, a tab bar item, a view, or a layout guide |

How it is placed:

| Property | Description |
| --- | --- |
| [`permittedArrowDirections`](ui-popover-presentation-controller/permittedarrowdirections.md) | Which directions the arrow can point |
| [`canOverlapSourceViewRect`](ui-popover-presentation-controller/canoverlapsourceviewrect.md) | Whether the popover can cover the source when the content doesn't fit |
| [`popoverLayoutMargins`](ui-popover-presentation-controller/popoverlayoutmargins.md) | The minimum distance between the popover and the screen edges |
| [`passthroughViews`](ui-popover-presentation-controller/passthroughviews.md) | Views outside the popover that can still be tapped while it is shown |
| [`backgroundColor`](ui-popover-presentation-controller/backgroundcolor.md) | The popover's background color |

Only the App itself can change these properties, and no event fires when they change. Set them before presenting.

## How it looks with and without a source

| | Bottom menu | Share sheet |
| --- | --- | --- |
| No source | In the middle of the screen with the background dimmed, at the same position and size as an alert box. The cancel-style button is shown at the bottom | At the bottom of the screen |
| `sourceView` is a button | Next to the button, with the arrow pointing at it. When presented with animation, above the button, or below or beside it if there is no room; when presented without animation, the system picks above or below, and both have been observed. **The cancel-style button isn't shown**, and the background isn't dimmed | Only a button against the bottom edge of the screen is accepted; the sheet appears right above it. The system doesn't use a view anywhere else: it reads back `null`, and the sheet appears at the bottom as usual |
| `sourceItem` is a navigation bar button | No arrow; the menu expands from that button and covers it | At the top of the screen, covering that button |

On iPhone, the share sheet accepts only two kinds of source: a navigation bar button, and a view whose bottom edge is within 40 pt of the bottom edge of the [safe area](ui-view.md#safe-area) (80 pt was tested and isn't accepted). Write any other source and the system discards it on the spot; [`sourceView`](ui-popover-presentation-controller/sourceview.md) reads back `null`.

## Examples

### Making a menu pop out from a button

Starting from a blank App, put a button in the middle of the view controller. Tapping it makes a menu pop out from that button.

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const more = UIButton.buttonWithType('system');
  more.setTitle('More', { forState: ['normal'] });
  more.frame = new CGRect(140, 400, 100, 44);
  page.view.addSubview(more);

  more.addEventListener('click', () => {
    const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
    sheet.addAction(UIAlertAction.actionWithTitle('Edit', { style: 'default' }));
    sheet.addAction(UIAlertAction.actionWithTitle('Delete', { style: 'destructive' }));
    sheet.addAction(UIAlertAction.actionWithTitle('Cancel', { style: 'cancel' }));
    const popover = sheet.popoverPresentationController;
    if (popover) popover.sourceView = more;
    page.presentViewController(sheet, { animated: true });
  });
});
```

**Effect**

- In the middle of the view controller is a button, "More".
- Tapping it shows the menu right above the button, with a small arrow pointing at the button. The menu contains "Edit" and a red "Delete", but no "Cancel".
- Without the line `popover.sourceView = more`, the menu appears in the middle of the screen, with "Cancel".

## Corresponding iOS API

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

## See also

- [Showing alerts and menus](../guides/alerts.md#pop-a-menu-out-of-a-button): making a bottom menu pop out from a button
- [`UIViewController.popoverPresentationController`](ui-view-controller/popoverpresentationcontroller.md): where to get this object
- [`UIAlertController`](ui-alert-controller.md): bottom menus
- [`UIActivityViewController`](ui-activity-view-controller.md): share sheets
