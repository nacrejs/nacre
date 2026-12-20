---
type: reference
native: UILabel.shadowColor
---

# `UILabel`: `shadowColor` property

The **`shadowColor`** property is the color of the text shadow. A text shadow is an extra copy of each character drawn beside it, with a sharp edge and no blur.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable.
- The default is `null`, meaning no shadow.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- The shadow's position is set by [`shadowOffset`](shadowoffset.md).
- Text shadows have no blur radius. For a shadow with a blurred edge, use the layer's shadow properties; see [`CALayer`](../ca-layer.md).

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`, and the color keeps its previous value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const label = new UILabel();
label.text = 'Title';
label.shadowColor = UIColor.colorWithRed(0, { green: 0, blue: 0, alpha: 0.25 });
label.shadowOffset = new CGSize(0, 2);
```

**Effect**: 2 pt directly below each character is an extra copy of the same shape in translucent black. **Not verified in the simulator.**

## Corresponding iOS API

`UILabel.shadowColor`.

## See also

- [`shadowOffset`](shadowoffset.md)
- [`UIColor`](../ui-color.md)
