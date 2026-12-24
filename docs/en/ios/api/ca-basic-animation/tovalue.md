---
type: reference
native: CABasicAnimation.toValue
---

# `CABasicAnimation`: `toValue` property

The **`toValue`** property is the end value of the animation.

## Value

The type depends on [`keyPath`](../ca-property-animation/keypath.md); see [Animatable properties](../ca-property-animation.md#animatable-properties). Or `null`.

- Readable and writable.
- Defaults to `null`.
- When it is not given, the animation ends at the property's value (**not verified in the simulator**); when only `fromValue` and `byValue` are given, the end value is their sum (**not verified in the simulator**). Using only `toValue` works.
- Values read back: numbers are numbers; `CGPoint`, `CGSize`, `CGRect`, and `CATransform3D` are the corresponding structs; colors are [`UIColor`](../ui-color.md) instances; paths and images are objects.
- Colors only accept `UIColor` instances (strings are no longer parsed). A dynamic color written here is stored as a `CGColor` snapshot at assignment time and reads back as a fixed `UIColor` wrapped from that `CGColor`, by the same rules as [Colors on layers](../ca-layer.md#colors-on-layers).
- Numeric `keyPath`s convert with `Number()`, throwing `TypeError` on non-finite values.
- Writing `null` clears the value; writing `undefined` throws `TypeError`.

### Invalid values

All of the following throw `TypeError`:

- Writing `undefined`: `toValue: expected a value or null, got undefined`
- No `keyPath` yet: `set keyPath before toValue; the value's type depends on it`
- `keyPath` is not animatable: `this keyPath cannot be animated`
- A number or struct does not match `keyPath`: for example, `toValue (position) must be a CGPoint`, `toValue (opacity) must be a finite number, got …`
- `keyPath` needs a color and the value is not a `UIColor` (including strings and numbers): `toValue (strokeColor) color needs a UIColor`
- `keyPath` needs a path and the value is not one: `toValue (path) needs a UIBezierPath`
- `keyPath` needs an image and the value is not one: `toValue (contents) needs a UIImage` (or `toValue (contents): UIImage has no backing CGImage` if the image has no backing bitmap)

## Examples

```js
const stroke = CABasicAnimation.animationWithKeyPath('strokeColor');
stroke.fromValue = UIColor.systemBlueColor;
stroke.toValue = UIColor.systemPinkColor;
stroke.duration = 1;
console.log(stroke.toValue instanceof UIColor);
```

**Effect**: once added to a shape layer, the stroke color fades from blue to pink over 1 second (**what appears on screen is not verified in the simulator**). The console logs `true`: reading it back gives a fixed `UIColor` snapshot.

## Corresponding iOS API

`CABasicAnimation.toValue`. Values that ObjC wraps as `NSNumber`, `NSValue`, `CGColorRef`, or `CGPathRef` are written here directly as numbers, structs, `UIColor` objects, and `UIBezierPath`.

## See also

- [`fromValue`](fromvalue.md): start value
- [`byValue`](byvalue.md): amount of change
- [`UIColor`](../ui-color.md): `UIColor` objects and usage
