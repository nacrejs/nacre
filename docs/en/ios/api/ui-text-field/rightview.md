---
type: reference
native: UITextField.rightView
---

# `UITextField`: `rightView` property

The **`rightView`** property is a view shown at the right end of the field, such as an icon. When it is shown is decided by [`rightViewMode`](rightviewmode.md).

## Value

A [`UIView`](../ui-view.md), or `null`.

- Readable and writable.
- Reading it back returns the same object that was written.
- The default is `null`; with `rightViewMode`, it reserves space on the right edge (checked via `rightViewRectForBounds()`); visual rendering across modes wasn't individually screenshotted.
- There is no change event: only the app's own code changes it.

### Invalid values

Writing a non-view value (other than `null`) throws `TypeError`.

## Examples

```js
const field = new UITextField();
const icon = new UIImageView();
icon.image = UIImage.systemImageNamed('magnifyingglass');
field.rightView = icon;
field.rightViewMode = 'always';
console.log(field.rightView === icon);
```

**Effect**: A magnifying glass is always shown at the right end of the text field. The console prints `true`. The icon's position is **not verified in the simulator**.

## Corresponding iOS API

`UITextField.rightView`.

## See also

- [`rightViewMode`](rightviewmode.md)
- [`rightViewRectForBounds()`](rightviewrectforbounds.md)
