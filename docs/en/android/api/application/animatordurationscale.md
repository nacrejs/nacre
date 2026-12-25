---
type: reference
native: "android.animation.ValueAnimator#getDurationScale"
---

# `Application`: `animatorDurationScale` property

The read-only **`animatorDurationScale`** property is the system's animator duration scale: the duration of every animation is multiplied by this number.

The user can change it in two places: "Animator duration scale" in the developer options, and "Remove animations" in the accessibility settings. When "Remove animations" is on, it is 0.

## Value

A number, 0 or greater.

- Readable: yes. Every read is the system's value at that moment.
- Writable: no. Assigning to it throws `TypeError`.
- When the setting hasn't been changed, it is `1`.
- When it is 0, an animation ends as soon as it starts: [`view.animate()`](../view/animate.md) fulfills with `true` right away and the properties go straight to their end values; [`ValueAnimator`](../value-animator.md) and [`ObjectAnimator`](../object-animator.md) dispatch `end` right away. [`requestAnimationFrame()`](../request-animation-frame.md) is not affected: its callbacks still run on every frame.
- When it isn't 0, the animation's actual duration is `duration` multiplied by it; for example, when it is 2, a 300-millisecond animation takes 600 milliseconds.
- When the user changes the setting, [`animatordurationscalechange`](animatordurationscalechange-event.md) is dispatched on `application`.

## Examples

```js
const reduced = application.animatorDurationScale === 0;
console.log(reduced ? 'The user turned animations off' : 'The animator duration scale is ' + application.animatorDurationScale);
```

**Result**: When the setting hasn't been changed, the console prints `The animator duration scale is 1`.

When the user has turned animations off, an animation computed frame by frame (`requestAnimationFrame()`) doesn't stop by itself; you have to check:

```js
/** @param {View} view */
function showHint(view) {
  if (application.animatorDurationScale === 0) {
    view.alpha = 1;
    return;
  }
  void view.animate({ alpha: 1 }, { duration: 300 });
}
```

**Effect**: When the user has turned on "Remove animations", the hint is shown right away; when it is off, it fades in. `animate()` already goes straight to the end value when the scale is 0; the check here only shows how to write it.

## Corresponding Android API

`ValueAnimator.getDurationScale()` (from Android 13), or reading the system setting `Settings.Global.ANIMATOR_DURATION_SCALE`. In JS both versions read this property. `ValueAnimator.areAnimatorsEnabled()` is written as `application.animatorDurationScale !== 0`.

## See also

- The [`animatordurationscalechange`](animatordurationscalechange-event.md) event
- [`Application`](../application.md)
