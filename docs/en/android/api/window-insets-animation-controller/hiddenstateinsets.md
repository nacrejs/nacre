---
type: reference
native: "android.view.WindowInsetsAnimationController#getHiddenStateInsets"
---

# `WindowInsetsAnimationController`: `hiddenStateInsets` property

The read-only **`hiddenStateInsets`** property is the insets (in dp) when the controlled windows are completely hidden.

## Value

A frozen [`Insets`](../insets.md) object.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.

## Examples

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
console.log('Hidden keyboard bottom', ctrl.hiddenStateInsets.bottom);
```

**Result**: Prints `0`.

## Corresponding Android API

`WindowInsetsAnimationController.getHiddenStateInsets()`.

## See also

- [`shownStateInsets`](shownstateinsets.md)
- [`currentInsets`](currentinsets.md)
