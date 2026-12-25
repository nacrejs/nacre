---
type: reference
native: "android.view.WindowInsetsAnimationController#finish"
---

# `WindowInsetsAnimationController`: `finish()` method

The **`finish()`** method ends interactive control and settles the controlled windows in the shown or hidden state.

## Syntax

```
finish(shown)
```

### Parameters

**`shown`**

A boolean (converted with `Boolean()`): `true` to settle in the shown state, `false` to settle in the hidden state.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- Missing `shown`.

**`DOMException`** (`InvalidStateError`)

- The controller is already finished or cancelled.

## Examples

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.finish(true);
```

**Result**: Ends control in the shown state and dispatches the [`finish`](finish-event.md) event afterwards.

## Corresponding Android API

`WindowInsetsAnimationController.finish(boolean shown)`.

## See also

- [`setInsetsAndAlpha()`](setinsetsandalpha.md)
- [`finish`](finish-event.md), [`isFinished`](isfinished.md)
