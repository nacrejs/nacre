---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onProgress"
---

# `WindowInsetsAnimationProgressEvent`: `animations` property

The read-only **`animations`** property is the window insets animations in progress in this frame.

## Value

A frozen array whose elements are [`WindowInsetsAnimation`](../window-insets-animation.md).

- Read-only. Assigning to it throws `TypeError`; the array is frozen, so adding, removing or changing elements doesn't work either.
- Each element is the same object as the [`animation`](../window-insets-animation-event/animation.md) that the `windowinsetsanimationprepare` and `windowinsetsanimationstart` of this animation carry. Its [`fraction`](../window-insets-animation/fraction.md), [`interpolatedFraction`](../window-insets-animation/interpolatedfraction.md) and [`alpha`](../window-insets-animation/alpha.md) have already been updated to the values of this frame.
- When none of the four `windowinsetsanimation…` events on the activity has a listener, an animation has already passed `windowinsetsanimationstart` by the time you add one; an animation that you add a listener for this late isn't in the array, and you won't receive its `windowinsetsanimationend` afterward either.
- When created with [`new`](constructor.md) without one, it is a frozen empty array.

On a Pixel 6 (Android 17, Gboard), when the keyboard pops up or hides, the array has only one element, and its `types` is `['ime']`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    for (const animation of ev.animations) {
      console.log(animation.types.join(','), animation.fraction.toFixed(2));
    }
  });
});
```

**Result**: Put an input field on the activity and tap it to bring up the keyboard. One line is printed per frame, for example `ime 0.25`: the insets that are moving and how far they have gone by time. On a Pixel 6 one pop-up prints 26 lines.

## Corresponding Android API

The `runningAnimations` parameter of `WindowInsetsAnimation.Callback.onProgress(WindowInsets insets, List<WindowInsetsAnimation> runningAnimations)`.

## See also

- [`windowInsets`](windowinsets.md): the insets of this frame
- [`WindowInsetsAnimation`](../window-insets-animation.md)
- [`windowinsetsanimationprogress`](../activity/windowinsetsanimationprogress-event.md)
