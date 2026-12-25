---
type: reference
native: "android.view.WindowInsetsAnimationController#getCurrentAlpha"
---

# `WindowInsetsAnimationController`: `currentAlpha` property

The read-only **`currentAlpha`** property is the current opacity of the controlled windows, from `0` to `1`.

## Value

A number (0 to 1).

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`; use [`setInsetsAndAlpha()`](setinsetsandalpha.md) to update it.

## Examples

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.setInsetsAndAlpha(ctrl.shownStateInsets, 0.5, 0.5);
console.log(ctrl.currentAlpha);
```

**Result**: Prints `0.5`.

## Corresponding Android API

`WindowInsetsAnimationController.getCurrentAlpha()`.

## See also

- [`setInsetsAndAlpha()`](setinsetsandalpha.md)
- [`currentFraction`](currentfraction.md)
