---
type: reference
native: UIPopoverPresentationController.sourceItem
---

# `UIPopoverPresentationController`: `sourceItem` property

The **`sourceItem`** property is the item the view controller pops out from. A navigation bar button can only be written here.

## Value

A [`UIBarButtonItem`](../ui-bar-button-item.md), [`UITabBarItem`](../ui-tab-bar-item.md), [`UIView`](../ui-view.md), [`UILayoutGuide`](../ui-layout-guide.md), or `null`.

- Readable and writable.
- The default is `null`: no source.
- With a navigation bar button: the popover has no arrow; it expands from that button and covers it. This is true for both bottom menus and share sheets. After that, [`permittedArrowDirections`](permittedarrowdirections.md) becomes an empty array, and later writes have no effect, even after `sourceItem` is cleared.
- With a view: same effect as writing it into [`sourceView`](sourceview.md); the popover appears next to the view with the arrow pointing at it.
- The share sheet discards sources it doesn't use, which then read back `null`; the rules are the same as for [`sourceView`](sourceview.md).
- No event fires when it changes: the system discards a source only at the moment it is written, and at all other times only the App itself can change it.

### Invalid values

- Not a native object: throws `TypeError: sourceItem needs a native object or null, got "More"`.
- A native object that isn't one of the four types above: throws `TypeError: sourceItem needs a UIBarButtonItem, UITabBarItem, UIView, UILayoutGuide or null`.

The value stays unchanged.

## Examples

```js
const page = new UIViewController();
const share = new UIBarButtonItem({ title: 'Share' });
page.navigationItem.rightBarButtonItems = [share];

share.addEventListener('click', () => {
  const sheet = new UIActivityViewController(['Check this out']);
  const popover = sheet.popoverPresentationController;
  if (popover) popover.sourceItem = share;
  page.presentViewController(sheet, { animated: true });
});
```

**Effect**: when `page` is in a navigation controller, tapping "Share" on the right of the navigation bar makes the share sheet expand from the top of the screen, covering that button.

## Corresponding iOS API

`UIPopoverPresentationController.sourceItem`. The deprecated `barButtonItem` isn't provided; use `sourceItem`.

## See also

- [`sourceView`](sourceview.md): popping out from a view
- [`UIBarButtonItem`](../ui-bar-button-item.md): navigation bar buttons
