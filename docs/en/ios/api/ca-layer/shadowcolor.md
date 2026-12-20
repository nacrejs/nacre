---
type: reference
native: CALayer.shadowColor
---

# `CALayer`: `shadowColor` property

The **`shadowColor`** property is the color of the shadow.

## Value

[`UIColor`](../ui-color.md) | `null`.

- Readable and writable.
- Defaults to an opaque black `UIColor`.
- Setting only the color doesn't make the shadow visible: [`shadowOpacity`](shadowopacity.md) defaults to 0.
- When you write a color that changes with light and dark mode (such as `UIColor.labelColor`), the layer stores a `CGColor` snapshot resolved at that moment and doesn't update when the mode switches later; reading it back returns a fixed `UIColor` wrapped from that `CGColor`. See [Colors on layers](../ca-layer.md#colors-on-layers).

### Invalid values

Passing a non-`UIColor` value (such as a string, number, or other native object) throws `TypeError`; see [`UIColor`](../ui-color.md#type-validation).

## Examples

```js
const card = new UIView();
card.backgroundColor = UIColor.systemBackgroundColor;
card.layer.shadowColor = UIColor.blackColor;
card.layer.shadowOpacity = 0.25;
```

**Effect**: A black shadow appears around the card. **How the shadow looks is not verified in the simulator.**

## Corresponding iOS API

`CALayer.shadowColor`.

## See also

- [`shadowOpacity`](shadowopacity.md), [`shadowRadius`](shadowradius.md), [`shadowOffset`](shadowoffset.md)
