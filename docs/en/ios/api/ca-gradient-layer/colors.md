---
type: reference
native: CAGradientLayer.colors
---

# `CAGradientLayer`: `colors` property

The **`colors`** property is the colors the gradient passes through in order.

## Value

An array of [`UIColor`](../ui-color.md) instances, or `null`.

- Readable and writable.
- Defaults to `null`.
- At least two colors are needed. With only one, `[]`, or `null`, it does not crash or throw (verified); whether no gradient is drawn visually is **not verified in the simulator**.
- Without [`locations`](locations.md), the colors are evenly distributed.
- Colors that change with light and dark mode are resolved at the moment of writing into `CGColor` snapshots according to the mode of the view that owns the layer, and don't change when the mode switches later; reading back returns an array of fixed `UIColor` objects wrapped from those `CGColor`s (not the original dynamic `UIColor` references). See [Colors on layers](../ca-layer.md#colors-on-layers).

### Invalid values

- Writing something that is not an array (and not `null`) throws `TypeError`.
- If even one item in the array is not a `UIColor` (such as a string, `null`, or number), `TypeError` is thrown, the whole assignment has no effect, and the existing gradient stays unchanged; see [`UIColor`](../ui-color.md#type-validation).

## Examples

```js
const gradient = new CAGradientLayer();
gradient.colors = [UIColor.systemIndigoColor, UIColor.systemPinkColor];
console.log(gradient.colors?.length, gradient.colors?.[0] instanceof UIColor);
```

**Result**: the console prints `2 true`. When displayed, it shades evenly from indigo at the top to pink at the bottom.

## Corresponding iOS API

`CAGradientLayer.colors`. In ObjC it's an array of `CGColor`; here you write an array of `UIColor`.

## See also

- [`locations`](locations.md)
- [`UIColor`](../ui-color.md)
