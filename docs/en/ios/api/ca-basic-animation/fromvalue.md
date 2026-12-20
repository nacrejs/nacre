---
type: reference
native: CABasicAnimation.fromValue
---

# `CABasicAnimation`: `fromValue` property

The **`fromValue`** property is the start value of the animation.

## Value

The type depends on [`keyPath`](../ca-property-animation/keypath.md); see [Animatable properties](../ca-property-animation.md#animatable-properties). Or `null`.

- Readable and writable.
- Defaults to `null`.
- When it is not given, the animation starts from the property's value. **Not verified in the simulator.**
- Values read back: numbers are numbers; `CGPoint`, `CGSize`, `CGRect`, and `CATransform3D` are the corresponding structs; colors are [`UIColor`](../ui-color.md) instances; paths and images are objects.
- Colors only accept `UIColor` instances (strings are no longer parsed). A dynamic color written here is stored as a `CGColor` snapshot at assignment time and reads back as a fixed `UIColor` wrapped from that `CGColor`, by the same rules as [Colors on layers](../ca-layer.md#colors-on-layers).
- Numeric `keyPath`s convert with `Number()`, throwing `TypeError` on non-finite values.
- Writing `null` clears the value; writing `undefined` throws `TypeError`.

### Invalid values

All of the following throw `TypeError`:

- Writing `undefined`: `fromValue: expected a value or null, got undefined`
- No `keyPath` yet: `set keyPath before fromValue; the value's type depends on it`
- `keyPath` is not animatable: `this keyPath cannot be animated`
- A number or struct does not match `keyPath`: for example, `fromValue (position) must be a CGPoint`, `fromValue (opacity) must be a finite number, got …`
- `keyPath` needs a color and the value is not a `UIColor` (including strings and numbers): `fromValue (strokeColor) color needs a UIColor`
- `keyPath` needs a path and the value is not one: `fromValue (path) needs a UIBezierPath`
- `keyPath` needs an image and the value is not one: `fromValue (contents) needs a UIImage` (or `fromValue (contents): UIImage has no backing CGImage` if the image has no backing bitmap)

## Examples

```js
const move = CABasicAnimation.animationWithKeyPath('position');
move.fromValue = new CGPoint(30, 80);
move.toValue = new CGPoint(270, 80);
move.duration = 0.6;
console.log(String(move.fromValue));
```

**Effect**: once added to a layer, the layer's center moves from (30, 80) to (270, 80) over 0.6 seconds. The console logs `CGPoint(30, 80)`.

## Corresponding iOS API

`CABasicAnimation.fromValue`. Values that ObjC wraps as `NSNumber`, `NSValue`, `CGColorRef`, or `CGPathRef` are written here directly as numbers, structs, `UIColor` objects, and `UIBezierPath`.

## See also

- [`toValue`](tovalue.md): end value
- [`byValue`](byvalue.md): amount of change
