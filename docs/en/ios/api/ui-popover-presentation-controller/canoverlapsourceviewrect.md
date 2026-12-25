---
type: reference
native: UIPopoverPresentationController.canOverlapSourceViewRect
---

# `UIPopoverPresentationController`: `canOverlapSourceViewRect` property

The **`canOverlapSourceViewRect`** property indicates whether the popover can cover the source when its content doesn't fit.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | When there is more content than available space, the popover can cover the source to gain more space |
| `false` | The popover doesn't cover the source; content that doesn't fit has to be scrolled into view |

- Readable and writable. Non-boolean values written are converted by truthiness.
- Bottom menus default to `false`; share sheets default to `true`.
- No event fires when it changes: only the App itself can change it.

## Examples

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.canOverlapSourceViewRect = true;
  console.log(popover.canOverlapSourceViewRect);
}
```

**Result**: logs `true` to the console.

## Corresponding iOS API

`UIPopoverPresentationController.canOverlapSourceViewRect`.

## See also

- [`permittedArrowDirections`](permittedarrowdirections.md)
