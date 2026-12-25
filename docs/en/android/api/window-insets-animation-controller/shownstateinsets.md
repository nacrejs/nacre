---
type: reference
native: "android.view.WindowInsetsAnimationController#getShownStateInsets"
---

# `WindowInsetsAnimationController`: `shownStateInsets` property

The read-only **`shownStateInsets`** property is the insets (in dp) when the controlled windows are fully shown.

## Value

A frozen [`Insets`](../insets.md) object.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.

## Examples

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
console.log('Shown keyboard height', ctrl.shownStateInsets.bottom);
```

**Result**: Prints the bottom height (in dp) when the keyboard is fully shown.

## Corresponding Android API

`WindowInsetsAnimationController.getShownStateInsets()`.

## See also

- [`hiddenStateInsets`](hiddenstateinsets.md)
- [`currentInsets`](currentinsets.md)
