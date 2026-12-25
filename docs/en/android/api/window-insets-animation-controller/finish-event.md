---
type: reference
native: "android.view.WindowInsetsAnimationControlListener#onFinished"
---

# `WindowInsetsAnimationController`: `finish` event

The **`finish`** event is dispatched after the controller finishes via [`finish()`](finish.md).

## Syntax

```
controller.addEventListener('finish', (event) => { })
```

## Event object

An [`Event`](../event.md). `target` is this controller. It cannot be canceled and carries no other data.

## When it is dispatched

- After [`finish()`](finish.md) is called and the system invokes `onFinished`.

## Examples

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.addEventListener('finish', () => {
  console.log('Done, isFinished =', ctrl.isFinished);
});
ctrl.finish(false);
```

**Result**: Prints `Done, isFinished = true`.

## Corresponding Android API

`WindowInsetsAnimationControlListener.onFinished(WindowInsetsAnimationController)`.

## See also

- [`cancel`](cancel-event.md)
- [`finish()`](finish.md)
