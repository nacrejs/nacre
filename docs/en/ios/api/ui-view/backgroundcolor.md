---
type: reference
native: UIView.backgroundColor
---

# `UIView`: `backgroundColor` property

The **`backgroundColor`** property is the view's background color.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable.
- The default is `null`, meaning transparent. A transparent view has a size and can contain subviews, but draws nothing itself.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Animatable. See [`UIView.animateWithDuration()`](animatewithduration.md).
- [`UIStackView`](../ui-stack-view.md) doesn't draw itself, so a background color set on it isn't visible.

### Invalid values

Writing a non-`UIColor` value (other than `null`, such as `'#GGG'` or `'systemIndigo'`) throws `TypeError`, and the color keeps its previous value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const card = new UIView();
card.backgroundColor = UIColor.systemIndigoColor;
console.log(card.backgroundColor === UIColor.systemIndigoColor);
card.backgroundColor = null;
console.log(card.backgroundColor);
```

**Result**: Prints `true`, then `null`.

## Corresponding iOS API

`UIView.backgroundColor`.

## See also

- [Colors](../ui-color.md): available colors and type validation
- [`alpha`](alpha.md)
