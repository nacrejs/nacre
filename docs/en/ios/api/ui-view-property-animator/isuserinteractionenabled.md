---
type: reference
native: UIViewPropertyAnimator.userInteractionEnabled
---

# `UIViewPropertyAnimator`: `isUserInteractionEnabled` property

The **`isUserInteractionEnabled`** property determines whether, while the animation is in progress, the views that are animating respond to touches.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | The animating views respond to touches as usual |
| `false` | While the animation is in progress, these views don't respond to touches |

- Readable and writable.
- Defaults to `true` (measured).
- Converted with `Boolean()` on write.
- No event fires when it changes: only code changes it.

### Invalid values

Writing it while the animation isn't `'inactive'` throws a [`DOMException`](../dom-exception.md) whose `name` is `'InvalidStateError'` (measured), and the value doesn't change. The message is `isUserInteractionEnabled needs an inactive animator; the animator is active`, ending with the animation's current [`state`](state.md).

## Examples

```js
const animator = new UIViewPropertyAnimator(0.3);
animator.isUserInteractionEnabled = false;
console.log(animator.isUserInteractionEnabled);
```

**Result**: Prints `false`.

## Corresponding iOS API

`UIViewPropertyAnimator.userInteractionEnabled` (the ObjC getter is `isUserInteractionEnabled`). In ObjC, writing it while the animation is in progress throws an ObjC exception; here it throws `InvalidStateError`.

## See also

- [`isManualHitTestingEnabled`](ismanualhittestingenabled.md)
- `isUserInteractionEnabled` on [`UIView`](../ui-view.md): the view's own switch
