---
type: reference
native: "android.view.View#setTranslationY"
---

# `View`: `translationY` property

The **`translationY`** property moves the view down by a distance from where the layout placed it, in [dp](../units.md).

## Value

A number, in dp, which can be fractional. Positive moves down, negative moves up.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `0`.
- It changes only where the view is drawn, not the layout: the positions of the parent and other child views are not affected.
- Animations also change it: [`animate()`](animate.md) and [`ObjectAnimator`](../object-animator.md). While the view is in an activity, what you read is the system's current value, and halfway through an animation you read an in-between value; when the view is taken out, the value at that moment stays in JS.

### Invalid values

Not a finite number (`'x'`, `NaN`, `undefined`): throws `TypeError`, for example `translationY: expected a finite number, got "x"`, and the value doesn't change. A number in a string is converted as usual.

## Examples

```js
const badge = new TextView();
badge.text = 'New';
badge.translationY = -40;
console.log(badge.translationY);
```

**Result**: The console prints `-40`. After it is put in an activity, `badge` is drawn 40 dp higher than its layout position.

## Corresponding Android API

`View.setTranslationY(float)` and `getTranslationY()`. Java takes pixels; here it is dp.

## See also

- [`translationX`](translationx.md), [`translationY`](translationy.md), [`translationZ`](translationz.md)
- [`animate()`](animate.md): change it with an animation
- [Units](../units.md#fractions): how fractional dp is handed to the system
