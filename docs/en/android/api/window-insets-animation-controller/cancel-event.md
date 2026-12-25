---
type: reference
native: "android.view.WindowInsetsAnimationControlListener#onCancelled"
---

# `WindowInsetsAnimationController`: `cancel` event

The **`cancel`** event is dispatched when an active controller is cancelled by the system or by the [`AbortSignal`](../abort-signal.md) passed to `controlWindowInsetsAnimation()`.

## Syntax

```
controller.addEventListener('cancel', (event) => { })
```

## Event object

An [`Event`](../event.md). `target` is this controller. It cannot be canceled and carries no other data.

## When it is dispatched

- The `signal` passed to `controlWindowInsetsAnimation()` is aborted while the controller is active.
- The system cancels control due to a focus change, the activity closing, or another animation taking over.

## Examples

```js
const ac = new AbortController();
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime'], { signal: ac.signal });
ctrl.addEventListener('cancel', () => {
  console.log('Cancelled, isCancelled =', ctrl.isCancelled);
});
ac.abort();
```

**Result**: Prints `Cancelled, isCancelled = true`.

## Corresponding Android API

`WindowInsetsAnimationControlListener.onCancelled(WindowInsetsAnimationController)`.

## See also

- [`finish`](finish-event.md)
- [`isCancelled`](iscancelled.md)
