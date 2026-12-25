---
type: reference
native: "android.view.WindowInsetsAnimationController#getCurrentFraction"
---

# `WindowInsetsAnimationController`: `currentFraction` property

The read-only **`currentFraction`** property is the current animation progress reported by the controller, from `0` to `1`.

## Value

A number (0 to 1).

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`; use [`setInsetsAndAlpha()`](setinsetsandalpha.md) to update it.

## Examples

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.setInsetsAndAlpha(ctrl.shownStateInsets, 1, 0.25);
console.log(ctrl.currentFraction);
```

**Result**: Prints `0.25`.

## Corresponding Android API

`WindowInsetsAnimationController.getCurrentFraction()`.

## See also

- [`setInsetsAndAlpha()`](setinsetsandalpha.md)
- [`currentAlpha`](currentalpha.md)
