---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onProgress"
---

# `WindowInsetsAnimationProgressEvent`: `windowInsets` property

The read-only **`windowInsets`** property is the insets of this frame of a window insets animation: how tall the keyboard is in this frame, and how much the status bar and the navigation bar each take.

## Value

A [`WindowInsets`](../window-insets.md), or `null`.

- Read-only. Assigning to it throws `TypeError`.
- An event dispatched by the runtime always carries it; it is never `null`. When created with [`new`](constructor.md) without one, it is `null`.
- All seven kinds of insets are in it, in [dp](../units.md). The kinds that are moving ([`types`](../window-insets-animation/types.md)) have the values of this frame.
- While an animation runs, what the activity's [`windowInsets`](../activity/windowinsets.md) reads is already the value at the end of the animation, not that of this frame. A UI that moves frame by frame with the keyboard needs to use the values here.
- Each frame is a new snapshot.

On a Pixel 6 (Android 17, Gboard), when the keyboard pops up, `ime.bottom` in successive frames is 0, 0, 14.9, 80.4 ... and keeps growing to 346.3; when it hides, the first two frames are still 346.3, and then it decreases to 0.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.softInputAdjust = 'resize';
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const spacer = new View();
  spacer.layout.height = 0;
  spacer.layout.weight = 1;
  const bar = new EditText();
  bar.hint = 'Say something';
  bar.layout.width = 'matchParent';
  root.addView(spacer);
  root.addView(bar);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets !== null) root.paddingBottom = insets.systemBars.bottom;
  });
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    const insets = ev.windowInsets;
    if (insets === null) return;
    // The input field is already above the navigation bar, so only move it up by the part where the keyboard is taller than the navigation bar
    bar.translationY = -Math.max(0, insets.ime.bottom - insets.systemBars.bottom);
  });
});
```

**Effect**: When you tap the input field at the bottom of the activity to bring up the keyboard, the input field moves up with the keyboard frame by frame; when the keyboard hides, it moves back down with it. The same approach was measured by screen recording on a Pixel 6: in every frame the bottom edge of the input field differs from the top edge of the keyboard by less than 1 pixel.

A change that plays no animation, such as switching to an emoji panel, doesn't dispatch this event, and this code doesn't move with it. For a way to follow both, see the example in [`WindowInsetsAnimation`](../window-insets-animation.md#move-an-input-bar-with-the-keyboard).

## Corresponding Android API

The `insets` parameter of `WindowInsetsAnimation.Callback.onProgress(WindowInsets insets, List<WindowInsetsAnimation> runningAnimations)`. Java uses pixels; here it is converted to dp. Java requires the callback to return the insets to the system; here there is no return value, and what the system gets is still the original insets.

## See also

- [`animations`](animations.md): the animations in progress in this frame
- [`WindowInsets`](../window-insets.md)
- [`windowinsetsanimationprogress`](../activity/windowinsetsanimationprogress-event.md)
