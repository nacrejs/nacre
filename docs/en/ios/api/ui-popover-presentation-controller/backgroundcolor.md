---
type: reference
native: UIPopoverPresentationController.backgroundColor
---

# `UIPopoverPresentationController`: `backgroundColor` property

The **`backgroundColor`** property is the popover's background color.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable. Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- The default is `null`: the system's background color.
- When the content inside the popover has its own background color, this color isn't visible. The effect on bottom menus and share sheets is **not verified**.
- No event fires when it changes: only the App itself can change it.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`, and the property keeps its previous value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.backgroundColor = UIColor.systemIndigoColor;
  console.log(popover.backgroundColor === UIColor.systemIndigoColor);
}
```

**Result**: logs `true` to the console.

## Corresponding iOS API

`UIPopoverPresentationController.backgroundColor`.

## See also

- [Colors](../ui-color.md)
