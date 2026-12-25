---
type: reference
native: UIViewPropertyAnimator.scrubsLinearly
---

# `UIViewPropertyAnimator`: `scrubsLinearly` property

The **`scrubsLinearly`** property determines whether, when [`fractionComplete`](fractioncomplete.md) is scrubbed while paused, the views move along a straight line or along the timing curve.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | The progress is proportional to the views' position: scrubbed to 0.5, the views are exactly halfway between the start and the end |
| `false` | Follows the animation's timing curve: scrubbed to 0.5, the views are where the curve is at 0.5 |

- Readable and writable.
- Defaults to `true` (measured).
- Converted with `Boolean()` on write.
- No event fires when it changes: only code changes it.
- The on-screen difference between the two values follows iOS's definition. When scrubbing a `'linear'` curve to 0.5, `alpha` stops halfway.

## Examples

```js
const animator = new UIViewPropertyAnimator(0.3, { curve: 'easeIn' });
animator.scrubsLinearly = false;
console.log(animator.scrubsLinearly);
```

**Result**: Prints `false`.

## Corresponding iOS API

`UIViewPropertyAnimator.scrubsLinearly`.

## See also

- [`fractionComplete`](fractioncomplete.md)
