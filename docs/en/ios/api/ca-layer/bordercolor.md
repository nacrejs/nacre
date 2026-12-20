---
type: reference
native: CALayer.borderColor
---

# `CALayer`: `borderColor` property

The **`borderColor`** property is the color of the border.

## Value

[`UIColor`](../ui-color.md) | `null`.

- Readable and writable.
- Defaults to an opaque black `UIColor`.
- When you write a color that changes with light and dark mode (such as `UIColor.labelColor`), the layer stores a `CGColor` snapshot resolved at that moment and doesn't update when the mode switches later; reading it back returns a newly wrapped fixed `UIColor` from that `CGColor`. See [Colors on layers](../ca-layer.md#colors-on-layers).
- To follow light and dark mode, write it again in `traitchange`; see the guide [Drawing rounded corners, shadows, gradients, and shapes with layers](../../guides/layers.md#updating-layer-colors-after-switching-light-and-dark-mode).

### Invalid values

Passing a non-`UIColor` value (such as a string, number, or other native object) throws `TypeError`; see [`UIColor`](../ui-color.md#type-validation).

## Examples

```js
const view = new UIView();
view.layer.borderWidth = 1;
view.layer.borderColor = UIColor.labelColor;
console.log(view.layer.borderColor instanceof UIColor);
```

**Result**: The console prints `true` (verified in the acceptance tests).

## Corresponding iOS API

`CALayer.borderColor`. In ObjC you write `UIColor.systemBlueColor.CGColor`; here you write `UIColor.systemBlueColor` directly.

## See also

- [`borderWidth`](borderwidth.md)
- [Colors on layers](../ca-layer.md#colors-on-layers)
