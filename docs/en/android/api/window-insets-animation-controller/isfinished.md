---
type: reference
native: "android.view.WindowInsetsAnimationController#isFinished"
---

# `WindowInsetsAnimationController`: `isFinished` property

The read-only **`isFinished`** property indicates whether the controller has finished via [`finish()`](finish.md).

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.

## Examples

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.finish(true);
console.log(ctrl.isFinished);
```

**Result**: Prints `true`.

## Corresponding Android API

`WindowInsetsAnimationController.isFinished()`.

## See also

- [`finish()`](finish.md), [`isReady`](isready.md), [`isCancelled`](iscancelled.md)
