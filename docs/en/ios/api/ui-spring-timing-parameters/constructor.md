---
type: reference
native: "-[UISpringTimingParameters initWithDampingRatio:initialVelocity:]"
---

# `UISpringTimingParameters()` constructor

The **`UISpringTimingParameters()`** constructor creates a spring timing curve.

## Syntax

```
new UISpringTimingParameters()
new UISpringTimingParameters({ dampingRatio[, initialVelocity] })
new UISpringTimingParameters({ mass, stiffness, damping[, initialVelocity] })
new UISpringTimingParameters({ duration, bounce[, initialVelocity] })
```

### Parameters

Pick one of the three ways. When none is given, it is the system's default spring.

**`options.dampingRatio`**

The damping ratio, from 0 to 1: 1 doesn't bounce, and smaller values bounce more.

**`options.mass`**, **`options.stiffness`**, **`options.damping`**

Describes the spring in physical terms: the mass of the attached object, the stiffness of the spring, and the damping coefficient. All three must be given together. With this way, how long the animation takes is decided by the spring, not by the duration of `UIViewPropertyAnimator`. This comes from iOS's documentation.

**`options.duration`**, **`options.bounce`**

Describes the spring by feel: `duration` is the approximate length, in seconds; `bounce` is the bounciness: 0 doesn't bounce, and larger values bounce more. Both must be given together.

**`options.initialVelocity`**

Optional. The initial velocity, a [`CGVector`](../cg-vector.md) or a plain object with all the fields `{ dx, dy }`. The unit is "multiples of the full distance per second"; see [`initialVelocity`](initialvelocity.md). When omitted, it is (0, 0) (measured). It can only be given together with one of the three ways above.

### Return value

The new `UISpringTimingParameters`.

### Exceptions

**`TypeError`**

| Situation | Error |
| --- | --- |
| Not all values of one way are given | `UISpringTimingParameters: mass, stiffness, damping go together; damping is missing` (measured) |
| Two ways are given together | `UISpringTimingParameters: give the spring one way only, got dampingRatio and duration/bounce` (measured) |
| Only `initialVelocity` is given | `UISpringTimingParameters: initialVelocity goes with dampingRatio, mass/stiffness/damping or duration/bounce` (measured) |
| A value doesn't convert to a finite number | `dampingRatio must be a finite number, got "x"` (measured) |
| `initialVelocity` is missing a field | `initialVelocity is missing dy, or it is not a finite number` (measured) |

**`RangeError`**

The system doesn't accept this set of values: `UISpringTimingParameters: the system refused (…)`, with the reason the system gave in the parentheses.

## Examples

```js
const a = new UISpringTimingParameters({ dampingRatio: 0.5, initialVelocity: { dx: 1, dy: 2 } });
const b = new UISpringTimingParameters({ mass: 1, stiffness: 100, damping: 10 });
const c = new UISpringTimingParameters({ duration: 0.5, bounce: 0.2 });
console.log(String(a.initialVelocity), String(b.initialVelocity), c.timingCurveType);
```

**Result**: Prints `CGVector(1, 2) CGVector(0, 0) spring`.

## Corresponding iOS API

`-[UISpringTimingParameters init]`, `initWithDampingRatio:`, `initWithDampingRatio:initialVelocity:`, `initWithMass:stiffness:damping:initialVelocity:`, `initWithDuration:bounce:`, and `initWithDuration:bounce:initialVelocity:` are a single constructor in JS, told apart by which options are given.

## See also

- [`initialVelocity`](initialvelocity.md)
- [`UIViewPropertyAnimator()`](../ui-view-property-animator/constructor.md): when you only need a damping ratio and no initial velocity, give `dampingRatio` directly to the constructor
