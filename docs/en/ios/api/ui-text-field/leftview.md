---
type: reference
native: UITextField.leftView
---

# `UITextField`: `leftView` property

The **`leftView`** property is a view shown at the left end of the field, such as an icon. When it is shown is decided by [`leftViewMode`](leftviewmode.md).

## Value

A [`UIView`](../ui-view.md), or `null`.

- Readable and writable.
- Reading it back returns the same object that was written. (Measured.)
- The default is `null`; reading it back returns the same `UIView`, and with `leftViewMode = 'always'` the view renders inside the left edge of the field.
- There is no change event: only the app's own code changes it.

### Invalid values

Writing a value that is not a view throws `TypeError`. (Measured.)

## Examples

```js
const field = new UITextField();
const icon = new UIImageView();
icon.image = UIImage.systemImageNamed('magnifyingglass');
field.leftView = icon;
field.leftViewMode = 'always';
console.log(field.leftView === icon);
```

**Effect**: The view is shown at the left end of the text field, and the console prints `true`.

## Corresponding iOS API

`UITextField.leftView`.

## See also

- [`leftViewMode`](leftviewmode.md)
- [`leftViewRectForBounds()`](leftviewrectforbounds.md)
