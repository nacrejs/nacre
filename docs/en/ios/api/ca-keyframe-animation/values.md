---
type: reference
native: CAKeyframeAnimation.values
---

# `CAKeyframeAnimation`: `values` property

The **`values`** property is the values the animation passes through in turn, that is, the keyframes.

## Value

An array whose items' type is determined by [`keyPath`](../ca-property-animation/keypath.md), by the same rules as [`CABasicAnimation.toValue`](../ca-basic-animation/tovalue.md); or `null`.

- Readable and writable.
- The default is `null`.
- After [`path`](path.md) is set, `values` has no effect.
- The time at which each value occurs is decided by [`keyTimes`](keytimes.md); when not set, they are evenly spaced.
- Between adjacent values the change is continuous by default; how it transitions is decided by [`calculationMode`](calculationmode.md).
- Every item must match `keyPath`'s type.
- For colors, every item must be a [`UIColor`](../ui-color.md) instance; reading back returns an array of fixed `UIColor` snapshots wrapped from `CGColor`.
- For images, each item read back is a new `UIImage` object, not the one written, and its `scale` is 1. For frame-by-frame animation from a set of images, see [Controlling animated image playback yourself](../../guides/images.md#controlling-animated-image-playback-yourself).
- Writing `null` or `undefined` clears it.

### Invalid values

All of the following throw `TypeError`, and the assignment has no effect:

- Not an array (and not `null` / `undefined`): `CAKeyframeAnimation.values needs an array or null, got …`.
- There is no `keyPath` yet: `set keyPath before values; the value's type depends on it`.
- An item does not match `keyPath` (for example passing a string or number for a color `keyPath`): color `keyPath`s throw `CAKeyframeAnimation.values (fillColor) color needs a UIColor`, and other kinds report their expected type as well.

## Examples

```js
const flash = CAKeyframeAnimation.animationWithKeyPath('fillColor');
flash.values = [UIColor.systemRedColor, UIColor.systemYellowColor, UIColor.systemGreenColor];
console.log((flash.values || []).length);

const move = CAKeyframeAnimation.animationWithKeyPath('position');
move.values = [new CGPoint(0, 0), new CGPoint(10, 20), new CGPoint(30, 5)];
console.log(String((move.values || [])[1]));
```

**Result**: Prints `3` first, then `CGPoint(10, 20)`.

## Corresponding iOS API

`CAKeyframeAnimation.values`. Items that must be wrapped in ObjC as `NSNumber`, `NSValue`, or `CGColorRef` are written here directly as numbers, structs, and `UIColor` objects.

## See also

- [`keyTimes`](keytimes.md)
- [Passing through several values](../../guides/animation.md#passing-through-several-values-in-turn)
