---
type: reference
native: CAShapeLayer.strokeColor
---

# `CAShapeLayer`: `strokeColor` property

The **`strokeColor`** property is the color of the line.

## Value

[`UIColor`](../ui-color.md) | `null`.

- Readable and writable.
- **Defaults to `null`, no stroke.** Setting only `lineWidth` without a color shows no line.
- A color that varies with light and dark mode stores a `CGColor` snapshot at assignment time and does not update when the mode switches later; reading it back returns a fixed `UIColor` wrapped from that `CGColor`. See [Colors on layers](../ca-layer.md#colors-on-layers).

### Invalid values

Passing a non-`UIColor` value (such as a string, number, or other native object) throws `TypeError`; see [`UIColor`](../ui-color.md#type-validation).

## Examples

```js
const shape = new CAShapeLayer();
shape.path = UIBezierPath.bezierPathWithRect(new CGRect(20, 20, 260, 120));
shape.fillColor = null;
shape.strokeColor = UIColor.systemBlueColor;
```

**Effect**: a rectangle with a blue outline 1 pt wide.

## Corresponding iOS API

`CAShapeLayer.strokeColor`.

## See also

- [`lineWidth`](linewidth.md)
- [`fillColor`](fillcolor.md)
