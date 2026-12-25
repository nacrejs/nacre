---
type: reference
native: UIPopoverPresentationController.passthroughViews
---

# `UIPopoverPresentationController`: `passthroughViews` property

The **`passthroughViews`** property is the views outside the popover that can still be tapped while the popover is shown.

## Value

An array of [`UIView`](../ui-view.md).

- Readable and writable. On write it also accepts `null`, which is the same as an empty array.
- The default is an empty array: while the popover is shown, tapping anywhere outside it closes the popover.
- The views written respond to taps as usual while the popover is shown, and tapping them doesn't close the popover.
- The array read back contains the views written, in the same order.
- No event fires when it changes: only the App itself can change it.

### Invalid values

- Neither an array nor `null`: throws `TypeError: passthroughViews must be an array of UIView or null, got an object`.
- The array contains something that isn't a view: throws `TypeError: passthroughViews needs an array of UIView`.

The value stays unchanged.

## Examples

```js
const toolbar = new UIView();
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.passthroughViews = [toolbar];
  console.log(popover.passthroughViews.length);
}
```

**Result**: logs `1` to the console.

## Corresponding iOS API

`UIPopoverPresentationController.passthroughViews`. `nil` reads back as an empty array.

## See also

- [`UIPopoverPresentationController`](../ui-popover-presentation-controller.md)
