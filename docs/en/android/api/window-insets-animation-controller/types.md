---
type: reference
native: "android.view.WindowInsetsAnimationController#getTypes"
---

# `WindowInsetsAnimationController`: `types` property

The read-only **`types`** property is which kinds of insets this controller is animating, for example `['ime']` for the soft keyboard.

## Value

A frozen array of strings.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- Element names match [`WindowInsetsAnimation.types`](../window-insets-animation/types.md).

## Examples

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
console.log(ctrl.types);
```

**Result**: The console prints `['ime']`.

## Corresponding Android API

`WindowInsetsAnimationController.getTypes()`. Java returns a bitmask of `WindowInsets.Type`; here it is an array of names.

## See also

- [`WindowInsetsAnimationController`](../window-insets-animation-controller.md)
