---
type: reference
native: CALayer.backgroundColor
---

# `CALayer`: `backgroundColor` property

The **`backgroundColor`** property is the layer's background color.

## Value

[`UIColor`](../ui-color.md) | `null`.

- Readable and writable.
- Defaults to `null`: no background color.
- When you write a color that changes with light and dark mode (such as `UIColor.labelColor`), the layer stores a `CGColor` snapshot resolved at that moment and doesn't update when the mode switches later; reading it back returns a fixed `UIColor` wrapped from that `CGColor`. See [Colors on layers](../ca-layer.md#colors-on-layers).
- For a view's own layer, use `view.backgroundColor`: it keeps the dynamic `UIColor` and follows automatically when the system switches modes.

### Invalid values

Passing a non-`UIColor` value (such as a string, number, or other native object) throws `TypeError`; see [`UIColor`](../ui-color.md#type-validation).

## Examples

```js
const layer = new CALayer();
layer.backgroundColor = UIColor.systemPinkColor;
console.log(layer.backgroundColor instanceof UIColor);
```

**Result**: The console prints `true`.

## Corresponding iOS API

`CALayer.backgroundColor`. In ObjC you write `color.CGColor`; here you write a `UIColor` instance directly.

## See also

- [Colors on layers](../ca-layer.md#colors-on-layers)
