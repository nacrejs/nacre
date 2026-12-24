---
type: reference
native: CABasicAnimation.byValue
---

# `CABasicAnimation`: `byValue` property

The **`byValue`** property is the amount by which the animation changes the property.

## Value

The type depends on [`keyPath`](../ca-property-animation/keypath.md); see [Animatable properties](../ca-property-animation.md#animatable-properties). Or `null`.

- Readable and writable.
- Defaults to `null`.
- When only `fromValue` and `byValue` are given, the end value is their sum. When only `byValue` is given, the animation goes from the property's value to the property's value plus `byValue` (using only `byValue` works; visual appearance of combining `fromValue` and `byValue` is **not verified in the simulator**).
- Values read back: numbers are numbers; `CGPoint`, `CGSize`, `CGRect`, and `CATransform3D` are the corresponding structs; colors are [`UIColor`](../ui-color.md) instances; paths and images are objects.
- Colors only accept `UIColor` instances (strings are no longer parsed). A dynamic color written here is stored as a `CGColor` snapshot at assignment time and reads back as a fixed `UIColor` wrapped from that `CGColor`, by the same rules as [Colors on layers](../ca-layer.md#colors-on-layers).
- Numeric `keyPath`s convert with `Number()`, throwing `TypeError` on non-finite values.
- Writing `null` clears the value; writing `undefined` throws `TypeError`.

### Invalid values

All of the following throw `TypeError`:

- Writing `undefined`: `byValue: expected a value or null, got undefined`
- No `keyPath` yet: `set keyPath before byValue; the value's type depends on it`
- `keyPath` is not animatable: `this keyPath cannot be animated`
- A number or struct does not match `keyPath`: for example, `byValue (position) must be a CGPoint`, `byValue (opacity) must be a finite number, got …`
- `keyPath` needs a color and the value is not a `UIColor` (including strings and numbers): `byValue (strokeColor) color needs a UIColor`
- `keyPath` needs a path and the value is not one: `byValue (path) needs a UIBezierPath`
- `keyPath` needs an image and the value is not one: `byValue (contents) needs a UIImage` (or `byValue (contents): UIImage has no backing CGImage` if the image has no backing bitmap)

## Examples

```js
const grow = CABasicAnimation.animationWithKeyPath('cornerRadius');
grow.fromValue = 0;
grow.byValue = 10;
grow.duration = 0.4;
console.log(grow.byValue);
```

**Effect**: once added to a layer, the corner radius goes from 0 to 10 pt over 0.4 seconds. The console logs `10`. **What appears on screen is not verified in the simulator.**

## Corresponding iOS API

`CABasicAnimation.byValue`. Values that ObjC wraps as `NSNumber`, `NSValue`, `CGColorRef`, or `CGPathRef` are written here directly as numbers, structs, `UIColor` objects, and `UIBezierPath`.

## See also

- [`fromValue`](fromvalue.md): start value
- [`toValue`](tovalue.md): end value
