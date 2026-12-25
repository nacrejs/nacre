---
type: reference
native: "android.view.WindowInsetsAnimationController#isReady"
---

# `WindowInsetsAnimationController`: `isReady` property

The read-only **`isReady`** property indicates whether the controller is still active and ready to be controlled (neither finished nor cancelled).

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Starts `true` when resolved; becomes `false` after [`finish()`](finish.md) or cancellation.

## Examples

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
console.log(ctrl.isReady);
ctrl.finish(false);
console.log(ctrl.isReady);
```

**Result**: Prints `true` first, then `false` after `finish(false)`.

## Corresponding Android API

`WindowInsetsAnimationController.isReady()`.

## See also

- [`isFinished`](isfinished.md), [`isCancelled`](iscancelled.md)
