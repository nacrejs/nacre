---
type: reference
native: "android.view.WindowInsetsAnimationController"
---

# `WindowInsetsAnimationController`: `hasZeroInsetsException` property

The read-only **`hasZeroInsetsException`** property indicates whether the controller was granted despite both shown and hidden insets being zero.

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.

## Examples

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
console.log(ctrl.hasZeroInsetsException);
```

**Result**: Prints a boolean.

## Corresponding Android API

Reflects the `WindowInsetsAnimationController` zero-insets exception where both `hiddenStateInsets` and `shownStateInsets` equal `Insets.NONE`.

## See also

- [`shownStateInsets`](shownstateinsets.md), [`hiddenStateInsets`](hiddenstateinsets.md)
