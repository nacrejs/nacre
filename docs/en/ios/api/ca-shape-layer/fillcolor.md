---
type: reference
native: CAShapeLayer.fillColor
---

# `CAShapeLayer`: `fillColor` property

The **`fillColor`** property is the color used to fill the area enclosed by the path.

## Value

[`UIColor`](../ui-color.md) | `null`.

- Readable and writable.
- **Defaults to an opaque black `UIColor`.** When you want only lines, you must set it to `null`; otherwise the area enclosed by the path is filled black.
- `null` means no fill.
- Paths that are not closed are filled too: for filling, the start and end points are treated as connected.
- A color that varies with light and dark mode stores a `CGColor` snapshot at assignment time and does not update when the mode switches later; reading it back returns a fixed `UIColor` wrapped from that `CGColor`. See [Colors on layers](../ca-layer.md#colors-on-layers).

### Invalid values

Passing a non-`UIColor` value (such as a string, number, or other native object) throws `TypeError`; see [`UIColor`](../ui-color.md#type-validation).

## Examples

```js
const shape = new CAShapeLayer();
shape.path = UIBezierPath.bezierPathWithRect(new CGRect(20, 20, 260, 120));
shape.fillColor = UIColor.systemOrangeColor;
```

**Effect**: a 260 × 120 pt rectangle filled orange.

## Corresponding iOS API

`CAShapeLayer.fillColor`. In ObjC you write `color.CGColor`; to clear it, write `null`.

## See also

- [`fillRule`](fillrule.md)
- [`strokeColor`](strokecolor.md)
