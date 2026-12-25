---
type: reference
native: UIPopoverPresentationController.popoverLayoutMargins
---

# `UIPopoverPresentationController`: `popoverLayoutMargins` property

The **`popoverLayoutMargins`** property is the minimum distance between the popover and each of the four screen edges.

## Value

A [`UIEdgeInsets`](../ui-edge-insets.md); all four fields are in [pt](../units.md).

- Readable and writable. On write it also accepts a plain object with the four fields `top`, `left`, `bottom`, and `right`; it always reads back as a `UIEdgeInsets`.
- The default is given by the system.
- The system always keeps clear of the status bar, so you don't need to account for it.
- No event fires when it changes: only the App itself can change it.

### Invalid values

- Not an object: throws `TypeError: popoverLayoutMargins needs an object with all of: top, left, bottom, right`.
- A field is missing or isn't a finite number: throws `TypeError: popoverLayoutMargins is missing left, or it is not a finite number` (the message names the first field with a problem).

The value stays unchanged.

## Examples

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.popoverLayoutMargins = new UIEdgeInsets(20, 20, 20, 20);
  console.log(popover.popoverLayoutMargins.top);
}
```

**Result**: logs `20` to the console.

## Corresponding iOS API

`UIPopoverPresentationController.popoverLayoutMargins`.

## See also

- [`UIEdgeInsets`](../ui-edge-insets.md)
