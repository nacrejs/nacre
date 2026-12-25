---
type: reference
native: "android.view.WindowInsetsAnimationController#isCancelled"
---

# `WindowInsetsAnimationController`: `isCancelled` property

The read-only **`isCancelled`** property indicates whether the controller has been cancelled.

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.

## Examples

```js
const ac = new AbortController();
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime'], { signal: ac.signal });
ctrl.addEventListener('cancel', () => { console.log(ctrl.isCancelled); });
ac.abort();
```

**Result**: Prints `true` when the `cancel` event fires.

## Corresponding Android API

`WindowInsetsAnimationController.isCancelled()`.

## See also

- [`cancel`](cancel-event.md), [`isReady`](isready.md), [`isFinished`](isfinished.md)
