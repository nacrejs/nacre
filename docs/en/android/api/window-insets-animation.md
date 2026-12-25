---
type: reference
native: android.view.WindowInsetsAnimation
status: partial
---

# `WindowInsetsAnimation`

**`WindowInsetsAnimation`** represents one animation of window insets, such as the soft keyboard popping up or hiding. During the animation, the insets the keyboard takes change in every frame, and the activity dispatches an event in every frame, so the UI can move together with the keyboard.

An animation is created by the system, and JS gets it from four events on the activity:

| Event | When | Event object |
| --- | --- | --- |
| [`windowinsetsanimationprepare`](activity/windowinsetsanimationprepare-event.md) | The animation is about to start | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) |
| [`windowinsetsanimationstart`](activity/windowinsetsanimationstart-event.md) | The animation has started, and the bounds are available | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) |
| [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md) | Every frame | [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md) |
| [`windowinsetsanimationend`](activity/windowinsetsanimationend-event.md) | The animation has ended | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) |

The same animation is the same object in these four events, so you can compare with `===`.

- [`types`](window-insets-animation/types.md) and [`duration`](window-insets-animation/duration.md) don't change from start to end.
- [`lowerBound`](window-insets-animation/lowerbound.md) and [`upperBound`](window-insets-animation/upperbound.md) are set at `windowinsetsanimationstart`, and are `null` before that.
- [`fraction`](window-insets-animation/fraction.md), [`interpolatedFraction`](window-insets-animation/interpolatedfraction.md) and [`alpha`](window-insets-animation/alpha.md) are updated to the values of that moment before each event is dispatched.

**Inheritance**: `WindowInsetsAnimation` doesn't inherit from any other class.

To make an input bar move with the keyboard frame by frame, see the guide [Move the UI with the keyboard](../guides/keyboard.md).

## Constructor

It can't be created with `new`. `new WindowInsetsAnimation()` throws `TypeError: Illegal constructor: WindowInsetsAnimation is given by the system`. Get it from the four events above.

## Instance properties

All the properties below are read-only. Assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`types`](window-insets-animation/types.md) <small>read-only</small> | Which kinds of insets are moving, for example `['ime']` |
| [`duration`](window-insets-animation/duration.md) <small>read-only</small> | The duration of the animation, in milliseconds. `null` for one that follows the finger and has no fixed duration |
| [`lowerBound`](window-insets-animation/lowerbound.md) <small>read-only</small> | The smallest the insets reach in the animation. For the keyboard, the bottom is 0 |
| [`upperBound`](window-insets-animation/upperbound.md) <small>read-only</small> | The largest the insets reach in the animation. For the keyboard, the bottom equals the keyboard's height |
| [`fraction`](window-insets-animation/fraction.md) <small>read-only</small> | How far it has gone by time, 0 to 1 |
| [`interpolatedFraction`](window-insets-animation/interpolatedfraction.md) <small>read-only</small> | How far it has gone by the system's speed curve, 0 to 1 |
| [`alpha`](window-insets-animation/alpha.md) <small>read-only</small> | The opacity of what is on these kinds of insets (such as the keyboard), 0 to 1 |

## The order of events in one animation

On a Pixel 6 (Android 17, Gboard), the keyboard popping up and hiding both follow this order:

1. `windowinsetsanimationprepare`. Reading `activity.windowInsets` now still gives the values at the start: when popping up, `ime` is 0.
2. [`windowinsetschange`](activity/windowinsetschange-event.md). It brings the values at the end: when popping up, `ime` is already the keyboard's height.
3. `windowinsetsanimationstart`. From now until the end, reading `activity.windowInsets` always gives the values at the end.
4. `windowinsetsanimationprogress`, once per frame. The insets of this frame are in the event's `windowInsets`.
5. `windowinsetsanimationend`.

So the value of each frame during the animation has to be taken from the `windowinsetsanimationprogress` event, not read from `activity.windowInsets`. On receiving `windowinsetsanimationprepare` you know that the insets this time are carried along by the animation, so don't move according to the `windowinsetschange` of step 2 for now, and handle it as usual after `windowinsetsanimationend`.

These events are all dispatched on the spot while the system is doing this frame, and can't be canceled. View properties you change in a listener are drawn in the same frame as this frame of the keyboard.

## Measurements for the keyboard

On a Pixel 6 (Android 17, 420 dpi, animation duration scale 1, Gboard):

| | Pop up | Hide |
| --- | --- | --- |
| `types` | `['ime']` | `['ime']` |
| `duration` | 285 ms | 285 ms |
| `lowerBound.bottom` | 0 | 0 |
| `upperBound.bottom` | 346.29 dp | 346.29 dp |
| Number of `windowinsetsanimationprogress` | 26 | 28 |

- When hiding, the bounds are the same as when popping up, not reversed.
- When popping up, in every frame `ime.bottom` equals `lowerBound.bottom + (upperBound.bottom − lowerBound.bottom) × interpolatedFraction`, within 1 dp (the system rounds to whole pixels).
- At `prepare` and `start`, `fraction` and `interpolatedFraction` are 0 and `alpha` is 1; at `end`, `fraction` is 1.
- Adjacent frames are 11 to 18 milliseconds apart.

The following cases were tried by hand:

- **Hiding the keyboard with the back gesture**: the animation follows the finger, `duration` is `null`, and there are 56 to 84 frames. When the gesture is abandoned halfway, `windowinsetsanimationend` is still dispatched and `fraction` is also 1; right after that comes a `windowinsetschange` in which `ime` returns to the keyboard's height (the keyboard coming back has no animation). So receiving `end` doesn't mean the keyboard is hidden; read `activity.windowInsets` once after `end`.
- **Switching to an emoji panel, and back to the letter keyboard**: the system plays no animation, none of the four events is dispatched, and only `windowinsetschange` is dispatched (`ime` jumps from 346.3 to 470.1).
- **Switching between Chinese and English layouts in the same keyboard**: the keyboard's height doesn't change, and no insets event is dispatched.
- **Rotating the screen while the keyboard is up**: when turned to landscape, Gboard fills the whole screen and takes no insets: there is still an animation, `duration` is 200 milliseconds, and `upperBound.bottom` is 0. When turned back to portrait, three `windowinsetschange` events come within 100 milliseconds, with `ime` being 482.3, 0 and 346.3 in turn, and then the keyboard pops up as usual.

## Examples

### Move an input bar with the keyboard

Start from a blank app. There is an input field at the bottom of the activity, and it moves frame by frame with the keyboard as the keyboard pops up and hides.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  // The system doesn't push the window; JS moves things itself
  activity.softInputAdjust = 'resize';

  const root = new LinearLayout();
  root.orientation = 'vertical';
  const spacer = new View();
  spacer.layout.height = 0;
  spacer.layout.weight = 1;
  const field = new EditText();
  field.hint = 'Say something';
  field.layout.width = 'matchParent';
  root.addView(spacer);
  root.addView(field);
  activity.contentView = root;

  /** @param {WindowInsets} insets */
  const follow = (insets) => {
    // The input field is already above the navigation bar, so only move it up by the part where the keyboard is taller than the navigation bar
    field.translationY = -Math.max(0, insets.ime.bottom - insets.systemBars.bottom);
  };

  /** @type {Set<WindowInsetsAnimation>} */
  const running = new Set();
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
    if (running.size === 0) follow(insets);
  });
  activity.addEventListener('windowinsetsanimationprepare', (ev) => {
    if (ev.animation !== null) running.add(ev.animation);
  });
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    if (ev.windowInsets !== null) follow(ev.windowInsets);
  });
  activity.addEventListener('windowinsetsanimationend', (ev) => {
    if (ev.animation !== null) running.delete(ev.animation);
    const insets = activity.windowInsets;
    if (running.size === 0 && insets !== null) follow(insets);
  });
});
```

**Effect**

- Tap the input field, and the keyboard pops up; the input field moves up with the keyboard frame by frame and stops above the keyboard.
- When the keyboard hides, the input field moves back down to the bottom with it.
- For a change that plays no animation, such as switching to an emoji panel, the input field moves into place at once on `windowinsetschange`.

Measured by screen recording on a Pixel 6, in every frame while the keyboard pops up and hides, the bottom edge of the input bar differs from the top edge of the keyboard by less than 1 pixel.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `view.setWindowInsetsAnimationCallback(callback)` | Listen to the four `windowinsetsanimation…` events on the activity |
| `Callback.onPrepare(animation)` | `windowinsetsanimationprepare` |
| `Callback.onStart(animation, bounds)` | `windowinsetsanimationstart`; the bounds are on `animation.lowerBound` / `upperBound` |
| `Callback.onProgress(insets, runningAnimations)` | `windowinsetsanimationprogress`, `e.windowInsets`, `e.animations` |
| `Callback.onEnd(animation)` | `windowinsetsanimationend` |
| `animation.getTypeMask()` | `animation.types`, an array of names |
| `animation.getDurationMillis()` | `animation.duration`; where Java gives -1 it is `null` |
| `animation.getFraction()` | `animation.fraction` |
| `animation.getInterpolatedFraction()` | `animation.interpolatedFraction` |
| `animation.getAlpha()` | `animation.alpha` |
| `bounds.getLowerBound()`, `bounds.getUpperBound()` | `animation.lowerBound`, `animation.upperBound` |

The callback isn't installed on a view; events are dispatched only on the activity. The system's dispatch passes down to the child views as usual, the return values of `onStart` and `onProgress` are handed back to the system as is, and JS doesn't change the insets. The unit of the insets is dp.

## See also

- [Move the UI with the keyboard](../guides/keyboard.md): the input bar following the keyboard
- [`WindowInsetsAnimationEvent`](window-insets-animation-event.md), [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md): the event objects that carry it
- [`softInputAdjust`](activity/softinputadjust.md): whether the system pushes the window when the keyboard pops up
- [`WindowInsets`](window-insets.md): the insets of each frame
