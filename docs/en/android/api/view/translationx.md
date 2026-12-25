---
type: reference
native: "android.view.View#setTranslationX"
---

# `View`: `translationX` property

The **`translationX`** property moves the view to the right by a distance from where the layout placed it, in [dp](../units.md).

## Value

A number, in dp, which can be fractional. Positive moves right, negative moves left.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `0`.
- It changes only where the view is drawn, not the layout: the positions of the parent and other child views are not affected.
- Animations also change it: [`animate()`](animate.md) and [`ObjectAnimator`](../object-animator.md). While the view is in an activity, what you read is the system's current value, and halfway through an animation you read an in-between value; when the view is taken out, the value at that moment stays in JS.

### Invalid values

Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `translationX: expected a finite number, got "x"`, and the value doesn't change. A number in a string is converted as usual.

## Examples

```js
const badge = new TextView();
badge.text = 'New';
badge.translationX = 12.5;
console.log(badge.translationX);
```

**Result**: The console prints `12.5`. After it is put in an activity, `badge` is drawn 12.5 dp to the right of its layout position.

## Corresponding Android API

`View.setTranslationX(float)` and `getTranslationX()`. Java takes pixels; here it is dp.

## See also

- [`translationX`](translationx.md), [`translationY`](translationy.md), [`translationZ`](translationz.md)
- [`animate()`](animate.md): change it with an animation
- [Units](../units.md#fractions): how fractional dp is handed to the system
