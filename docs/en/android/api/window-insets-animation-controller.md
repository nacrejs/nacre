---
type: reference
native: android.view.WindowInsetsAnimationController
---

# `WindowInsetsAnimationController`

**`WindowInsetsAnimationController`** represents an interactive window insets animation controlled frame by frame by JS (such as dragging the soft keyboard with a finger). It provides the shown and hidden bounds, lets each frame update the current insets, alpha, and fraction, and ends with finishing or cancellation.

Obtained from the `Promise` returned by [`WindowInsetsController.controlWindowInsetsAnimation()`](window-insets-controller/controlwindowinsetsanimation.md).

**Inheritance**: [`EventTarget`](event-target.md) → `WindowInsetsAnimationController`

## Constructor

Can't be created with `new`. `new WindowInsetsAnimationController()` throws `TypeError: Illegal constructor: WindowInsetsAnimationController is created by the system, not by new`.

## Instance properties

All properties are read-only; assigning to them throws `TypeError`. Lengths are in dp.

| Property | Description |
| --- | --- |
| [`types`](window-insets-animation-controller/types.md) <small>read-only</small> | Which kinds of insets this controller is animating, as a frozen array |
| [`shownStateInsets`](window-insets-animation-controller/shownstateinsets.md) <small>read-only</small> | Insets when fully shown ([`Insets`](insets.md)) |
| [`hiddenStateInsets`](window-insets-animation-controller/hiddenstateinsets.md) <small>read-only</small> | Insets when completely hidden ([`Insets`](insets.md)) |
| [`currentInsets`](window-insets-animation-controller/currentinsets.md) <small>read-only</small> | Current insets ([`Insets`](insets.md)) |
| [`currentAlpha`](window-insets-animation-controller/currentalpha.md) <small>read-only</small> | Current opacity, 0 to 1 |
| [`currentFraction`](window-insets-animation-controller/currentfraction.md) <small>read-only</small> | Current animation fraction, 0 to 1 |
| [`isReady`](window-insets-animation-controller/isready.md) <small>read-only</small> | Whether the controller is still active (not finished and not cancelled) |
| [`isFinished`](window-insets-animation-controller/isfinished.md) <small>read-only</small> | Whether it finished via `finish()` |
| [`isCancelled`](window-insets-animation-controller/iscancelled.md) <small>read-only</small> | Whether it was cancelled |
| [`hasZeroInsetsException`](window-insets-animation-controller/haszeroinsetsexception.md) <small>read-only</small> | Whether control was granted even with zero shown and hidden insets |

## Instance methods

| Method | Description |
| --- | --- |
| [`setInsetsAndAlpha()`](window-insets-animation-controller/setinsetsandalpha.md) | Updates the current insets, alpha, and fraction |
| [`finish()`](window-insets-animation-controller/finish.md) | Ends control, settling in the shown or hidden state |

## Events

| Event | When dispatched |
| --- | --- |
| [`finish`](window-insets-animation-controller/finish-event.md) | After finishing via `finish()` |
| [`cancel`](window-insets-animation-controller/cancel-event.md) | After cancellation by the system or an `AbortSignal` |

## Examples

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
  ctrl.addEventListener('finish', () => { console.log('Animation finished'); });
  ctrl.setInsetsAndAlpha({ bottom: ctrl.shownStateInsets.bottom / 2 }, 0.5, 0.5);
  ctrl.finish(true);
});
```

**Result**: Moves the soft keyboard halfway with 0.5 alpha, then finishes in the shown state and logs `Animation finished`.

## Corresponding Android API

`android.view.WindowInsetsAnimationController`. Its `Insets` values are pixels in Java and are converted to dp using the activity's density in JS.

## See also

- [`WindowInsetsController.controlWindowInsetsAnimation()`](window-insets-controller/controlwindowinsetsanimation.md)
- [`WindowInsetsAnimation`](window-insets-animation.md): read-only event object for system-driven animations
