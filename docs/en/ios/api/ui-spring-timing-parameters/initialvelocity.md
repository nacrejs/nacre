---
type: reference
native: UISpringTimingParameters.initialVelocity
---

# `UISpringTimingParameters`: `initialVelocity` property

The **`initialVelocity`** property is the spring's initial velocity: the speed the views already have when the animation starts.

## Value

A [`CGVector`](../cg-vector.md). The unit is "multiples of the full distance per second": 1 means that at this speed, the full distance is covered in exactly 1 second. `dx` and `dy` are the initial velocities in the horizontal and vertical directions. How the two components apply to each property comes from iOS's documentation.

- Read-only.
- Defaults to (0, 0) (measured).
- The value is the one given at creation (measured). Each read returns a new `CGVector`.

## Examples

On release, carry the card to the end at the finger's speed. `speed` is the finger's speed when it lifted (pt per second), and `remaining` is the distance left (pt):

```js
const speed = 600;
const remaining = 200;
const spring = new UISpringTimingParameters({
  dampingRatio: 0.8,
  initialVelocity: new CGVector(0, speed / remaining),
});
console.log(String(spring.initialVelocity));
```

**Result**: Prints `CGVector(0, 3)`: the remaining distance would be covered 3 times per second.

## Corresponding iOS API

`UISpringTimingParameters.initialVelocity`.

## See also

- [`continueAnimationWithTimingParameters()`](../ui-view-property-animator/continueanimationwithtimingparameters.md): continue with it after release
- [`UIPanGestureRecognizer`](../ui-pan-gesture-recognizer.md): the drag gesture; get the finger's velocity from it
