---
type: reference
native: "android.view.WindowInsetsAnimationController#getCurrentInsets"
---

# `WindowInsetsAnimationController`: `currentInsets` property

The read-only **`currentInsets`** property is the current insets (in dp) applied to the controlled windows.

## Value

A frozen [`Insets`](../insets.md) object.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`; use [`setInsetsAndAlpha()`](setinsetsandalpha.md) to update it.

## Examples

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.setInsetsAndAlpha({ bottom: 100 }, 0.5, 0.5);
console.log(ctrl.currentInsets.bottom);
```

**Result**: Prints a value close to `100` (rounded to pixels and converted back to dp).

## Corresponding Android API

`WindowInsetsAnimationController.getCurrentInsets()`.

## See also

- [`setInsetsAndAlpha()`](setinsetsandalpha.md)
- [`shownStateInsets`](shownstateinsets.md), [`hiddenStateInsets`](hiddenstateinsets.md)
