---
type: reference
native: "android.view.WindowInsetsAnimationController#setInsetsAndAlpha"
---

# `WindowInsetsAnimationController`: `setInsetsAndAlpha()` method

The **`setInsetsAndAlpha()`** method updates the controlled windows' current insets (in dp), opacity, and animation fraction.

## Syntax

```
setInsetsAndAlpha(insets)
setInsetsAndAlpha(insets, alpha)
setInsetsAndAlpha(insets, alpha, fraction)
```

### Parameters

**`insets`**

An [`Insets`](../insets.md) object, or an object with optional `left`, `top`, `right`, and `bottom` numbers in dp (omitted sides default to `0`).

**`alpha`**

Optional opacity from `0` to `1`. Defaults to `1`.

**`fraction`**

Optional animation fraction from `0` to `1`. Defaults to `0`.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- Missing `insets`, `insets` is not an object, or any inset side, `alpha`, or `fraction` is not a finite number.

**`RangeError`**

- `alpha` or `fraction` is outside `0` to `1`.

**`DOMException`** (`InvalidStateError`)

- The controller is already finished or cancelled.

## Examples

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.setInsetsAndAlpha({ bottom: ctrl.shownStateInsets.bottom * 0.5 }, 0.8, 0.5);
```

**Result**: Positions the soft keyboard at half height with 0.8 alpha.

## Corresponding Android API

`WindowInsetsAnimationController.setInsetsAndAlpha(Insets insets, float alpha, float fraction)`. In JS, insets are given in dp and converted to pixels using the activity's density.

## See also

- [`finish()`](finish.md)
- [`currentInsets`](currentinsets.md), [`currentAlpha`](currentalpha.md), [`currentFraction`](currentfraction.md)
