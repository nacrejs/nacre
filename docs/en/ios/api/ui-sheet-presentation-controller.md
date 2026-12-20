---
type: reference
native: UISheetPresentationController
status: partial
---

# `UISheetPresentationController`

**`UISheetPresentationController`** represents the configuration for presenting a view controller as a resizable bottom sheet: which height stops ("detents") the sheet can rest at, which detent is currently selected, whether a drag grabber is shown at the top, which detent stops dimming the background behind the sheet, and more.

This object is created by the system; get it from the view controller's [`sheetPresentationController`](ui-view-controller/sheetpresentationcontroller.md). It exists when [`modalPresentationStyle`](ui-view-controller/modalpresentationstyle.md) is `'automatic'` (default), `'pageSheet'`, or `'formSheet'`; for other styles such as `'fullScreen'` or `'popover'`, it is `null`.

**Inheritance**: `EventTarget` → `NSObject` → [`UIPresentationController`](ui-presentation-controller.md) → `UISheetPresentationController`

## Constructor

Can't be created with `new`. `new UISheetPresentationController()` throws `TypeError: Illegal constructor: UISheetPresentationController has no public initializer; read it from a page's sheetPresentationController`. Get it from the view controller's [`sheetPresentationController`](ui-view-controller/sheetpresentationcontroller.md).

## Instance properties

Detents and height:

| Property | Description |
| --- | --- |
| [`detents`](ui-sheet-presentation-controller/detents.md) | Ordered list of resting detents (`UISheetPresentationControllerDetent[]`), from smallest to largest |
| [`selectedDetentIdentifier`](ui-sheet-presentation-controller/selecteddetentidentifier.md) | Identifier of the currently selected detent, or `null` |
| [`largestUndimmedDetentIdentifier`](ui-sheet-presentation-controller/largestundimmeddetentidentifier.md) | Largest detent identifier that does not dim the background behind the sheet, or `null` |
| [`prefersScrollingExpandsWhenScrolledToEdge`](ui-sheet-presentation-controller/prefersscrollingexpandswhenscrolledtoedge.md) | Whether scrolling a descendant scroll view expands the sheet when scrolled to the top edge |

Appearance and sizing:

| Property | Description |
| --- | --- |
| [`prefersGrabberVisible`](ui-sheet-presentation-controller/prefersgrabbervisible.md) | Whether to show the drag grabber at the top of the sheet |
| [`preferredCornerRadius`](ui-sheet-presentation-controller/preferredcornerradius.md) | Preferred corner radius in [pt](units.md), or `null` for the system default |
| [`sourceView`](ui-sheet-presentation-controller/sourceview.md) | The view the sheet visually centers over on wider screens |
| [`prefersPageSizing`](ui-sheet-presentation-controller/preferspagesizing.md) | Whether the sheet sizes for readable content width instead of `preferredContentSize` |
| [`prefersEdgeAttachedInCompactHeight`](ui-sheet-presentation-controller/prefersedgeattachedincompactheight.md) | Whether the sheet stays edge-attached in compact height instead of going full screen |
| [`widthFollowsPreferredContentSizeWhenEdgeAttached`](ui-sheet-presentation-controller/widthfollowspreferredcontentsizewhenedgeattached.md) | Whether edge-attached sheet width follows `preferredContentSize` |

## Instance methods

| Method | Description |
| --- | --- |
| [`invalidateDetents()`](ui-sheet-presentation-controller/invalidatedetents.md) | Asks UIKit to re-evaluate custom detents on the next layout pass |
| [`animateChanges()`](ui-sheet-presentation-controller/animatechanges.md) | Applies property changes synchronously with a sheet transition animation |

## Events

| Event | When it fires |
| --- | --- |
| [`detentchange`](ui-sheet-presentation-controller/detentchange-event.md) | The user interactively dragged the sheet to a different detent |

Cannot be canceled: `cancelable` is `false`. Changing `selectedDetentIdentifier` programmatically does not fire this event.

## Examples

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const root = new UIViewController();
  root.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = root;
  win.makeKeyAndVisible();

  const openBtn = UIButton.buttonWithType('system');
  openBtn.setTitle('Open Sheet', { forState: ['normal'] });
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
        console.log('Current detent:', sheet.selectedDetentIdentifier);
      });
    }
    root.presentViewController(modal, { animated: true });
  });
});
```

**Effect**: tapping the button presents a sheet with a drag grabber and three detents (260 pt, medium, large), keeping the background undimmed at the 260 pt detent. Dragging between detents prints the new detent identifier (interactive dragging with a real finger is **not verified in the simulator**).

## Corresponding iOS API

`UISheetPresentationController`. The delegate method `sheetPresentationControllerDidChangeSelectedDetentIdentifier:` is exposed as the `detentchange` event, sharing the delegate cleanly with modal dismissal events.

## See also

- [`UIViewController.sheetPresentationController`](ui-view-controller/sheetpresentationcontroller.md): where to get this object
- [`UISheetPresentationControllerDetent`](ui-sheet-presentation-controller-detent.md): medium, large, and custom height detents
- [`UISheetPresentationControllerDetentResolutionContext`](ui-sheet-presentation-controller-detent-resolution-context.md): context passed to dynamic detent resolvers
