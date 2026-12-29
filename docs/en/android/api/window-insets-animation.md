---
type: reference
native: android.view.WindowInsetsAnimation
status: partial
---

# `WindowInsetsAnimation`

**`WindowInsetsAnimation`** represents an active window insets animation, such as the soft keyboard sliding in or out. Bounds `lowerBound` and `upperBound` use **native physical pixels (`px`)**.

Instances are created by the system and delivered on [`Activity`](activity.md) through four events:

| Event | When | Event object |
| --- | --- | --- |
| `windowinsetsanimationprepare` | Animation is about to start | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) |
| `windowinsetsanimationstart` | Animation starts and bounds are populated | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) |
| `windowinsetsanimationprogress` | Each frame of the animation | [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md) |
| `windowinsetsanimationend` | Animation finishes | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) |

The same animation shares the same `WindowInsetsAnimation` object across all four events (`===`).

**Inheritance**: `WindowInsetsAnimation` does not inherit from any class.

See [Moving UI with the keyboard](../guides/keyboard.md).

## Constructor

Cannot be constructed with `new`. `new WindowInsetsAnimation()` throws `TypeError`. Obtain instances from the four events above.

## Instance properties

All properties are read-only.

| Property | Description |
| --- | --- |
| `typeMask` <small>read-only</small> | [`WindowInsetsType`](window-insets-type.md) bitmask of animating inset types (for example, `WindowInsetsType.ime()`) |
| `durationMillis` <small>read-only</small> | Animation duration in milliseconds |
| `lowerBound` <small>read-only</small> | Lower-bound [`Insets`](insets.md) in native `px`, or `null` before `windowinsetsanimationstart` |
| `upperBound` <small>read-only</small> | Upper-bound [`Insets`](insets.md) in native `px`, or `null` before `windowinsetsanimationstart` |
| `fraction` <small>read-only</small> | Raw animation progress from 0 to 1 |
| `interpolatedFraction` <small>read-only</small> | Interpolated animation progress from 0 to 1 |
| `alpha` <small>read-only</small> | Opacity of the animating insets window from 0 to 1 |

## Example

```js
activity.addEventListener('windowinsetsanimationstart', (e) => {
  const anim = e.animation;
  if (!anim) return;
  const hasIme = (anim.typeMask & WindowInsetsType.ime()) !== 0;
  console.log('ime animation:', hasIme, 'duration:', anim.durationMillis, 'upper bottom px:', anim.upperBound?.bottom);
});
```

## Corresponding Android API

`android.view.WindowInsetsAnimation` and `WindowInsetsAnimation.Bounds`.

## See also

- [`WindowInsetsAnimationEvent`](window-insets-animation-event.md)
- [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md)
- [`WindowInsetsType`](window-insets-type.md)
- [`Insets`](insets.md)
- [Moving UI with the keyboard](../guides/keyboard.md)
