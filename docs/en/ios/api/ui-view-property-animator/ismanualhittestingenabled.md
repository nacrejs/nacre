---
type: reference
native: UIViewPropertyAnimator.manualHitTestingEnabled
---

# `UIViewPropertyAnimator`: `isManualHitTestingEnabled` property

The **`isManualHitTestingEnabled`** property determines whether, while the animation is in progress, the view a touch lands on is decided by where views are on screen right now.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | Touches are hit-tested against where views are on screen right now. Use it to tap a view that is moving |
| `false` | Touches are hit-tested against where views will end up: as soon as the animation starts, the properties already hold their end values |

- Readable and writable.
- Defaults to `false` (measured).
- Converted with `Boolean()` on write.
- No event fires when it changes: only code changes it.

## Examples

```js
const animator = new UIViewPropertyAnimator(0.3);
animator.isManualHitTestingEnabled = true;
console.log(animator.isManualHitTestingEnabled);
```

**Result**: Prints `true`.

## Corresponding iOS API

`UIViewPropertyAnimator.manualHitTestingEnabled` (the ObjC getter is `isManualHitTestingEnabled`).

## See also

- [`isUserInteractionEnabled`](isuserinteractionenabled.md)
