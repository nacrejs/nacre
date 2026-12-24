---
type: reference
native: UIView.tintColor
---

# `UIView`: `tintColor` property

The **`tintColor`** property is the view's tint color: system buttons' text, template images, and controls such as switches are colored with it. A subview that doesn't set its own inherits its superview's.

## Value

A [`UIColor`](../ui-color.md) object.

- Readable and writable.
- Accepts a `UIColor` object or `null` on write; reads back a `UIColor` object.
- Writing `null` clears the view's own tint color so it uses the superview's. A newly created view reads back a non-null system default `UIColor`.
- Works the same on subclasses ([`UIButton`](../ui-button.md), [`UITextField`](../ui-text-field.md), and so on) (verified by testing).
- When a subview doesn't set its own `tintColor`, reading `child.tintColor` inherits the superview's tint color.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`, and the color keeps its previous value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const parent = new UIView();
const child = UIButton.buttonWithType('system');
child.setTitle('Submit', { forState: ['normal'] });
parent.addSubview(child);

parent.tintColor = UIColor.systemRedColor;
console.log(parent.tintColor === UIColor.systemRedColor);
```

**Effect**: `child`'s text appears red. Logs `true`.

## Corresponding iOS API

`UIView.tintColor`.

## See also

- [`tintAdjustmentMode`](tintadjustmentmode.md)
- [Colors](../ui-color.md)
