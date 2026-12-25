---
type: reference
native: UIViewPropertyAnimator.interruptible
---

# `UIViewPropertyAnimator`: `isInterruptible` property

The **`isInterruptible`** property determines whether the animation can be controlled partway: paused, scrubbed, reversed, and stopped.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | Can be controlled partway |
| `false` | Can only play from start to end. Calling pause, stop, or writing `isReversed` before it finishes throws `InvalidStateError` (measured) |

- Readable and writable.
- Defaults to `true` (measured).
- Converted with `Boolean()` on write.
- No event fires when it changes: only code changes it.

### Invalid values

Writing it while the animation isn't `'inactive'` throws a [`DOMException`](../dom-exception.md) whose `name` is `'InvalidStateError'` (measured), and the value doesn't change. The message is `isInterruptible needs an inactive animator; the animator is active`, ending with the animation's current [`state`](state.md).

## Examples

```js
const animator = new UIViewPropertyAnimator(0.3);
animator.isInterruptible = false;
console.log(animator.isInterruptible);
```

**Result**: Prints `false`.

## Corresponding iOS API

`UIViewPropertyAnimator.interruptible` (the ObjC getter is `isInterruptible`). In ObjC, writing it while the animation is in progress throws an ObjC exception; here it throws `InvalidStateError`.

## See also

- [`state`](state.md)
