---
type: reference
native: "android.view.View#setOnApplyWindowInsetsListener"
---

# `Activity`: `windowinsetschange` event

The **`windowinsetschange`** event is dispatched when the window insets of the activity change: screen rotation, split screen, the keyboard appearing or disappearing, switching to the emoji panel. In the listener, read [`activity.windowInsets`](windowinsets.md) to get the new value.

## Syntax

```
activity.addEventListener('windowinsetschange', (event) => { })
```

## Event object

A plain [`Event`](../event.md), with no fields besides `type` and `target`. Read the new insets from [`activity.windowInsets`](windowinsets.md).

- `target` is the activity.
- Can't be canceled: `cancelable` is `false`.

## When it is dispatched

- Dispatched immediately: the system dispatches the insets while it lays out this frame, and waits for the listeners to finish before continuing the layout. Padding and positions changed in the listener take effect in this frame.
- Dispatched once, the first time the system dispatches the insets after the activity's window is attached to the screen. So adding a listener in the `activitycreate` of `application` receives it when the value first exists. If you add the listener later, first read `activity.windowInsets` once yourself.
- After that it is dispatched only when the value you read has changed. The system often dispatches the same values repeatedly, and those times it isn't dispatched. Occasionally it is also dispatched twice in a row with the same value read (seen in split screen); if the listener sets things according to the value read, setting them once more has no effect.
- When the keyboard appears or disappears with an animation, it is dispatched between [`windowinsetsanimationprepare`](windowinsetsanimationprepare-event.md) and [`windowinsetsanimationstart`](windowinsetsanimationstart-event.md), and what you read then is already the end-point value of the animation: when appearing, `ime` is already the height of the keyboard. If you move things according to it, the first frame jumps to the end point. An interface that moves with the keyboard frame by frame shouldn't move according to this event after receiving `windowinsetsanimationprepare`, and handles it as usual again after [`windowinsetsanimationend`](windowinsetsanimationend-event.md).
- Changes such as switching to the emoji panel or back to the letter keyboard aren't animated by the system and only dispatch this event.
- Not dispatched after the activity is destroyed. Adding a listener on a destroyed activity doesn't throw.

On a Pixel 6 (Android 17):

| Change | left, top, right, bottom of `systemBars` (dp) |
| --- | --- |
| Started in portrait | 0, about 48.8, 0, 24 |
| Rotated to landscape | 0, about 28.2, 0, 24 |
| Split screen, in the top half | 0, about 48.8, 0, 0 |
| Split screen, in the bottom half | 0, 0, 0, 24 |

This event was dispatched for every change.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const title = new TextView();
  title.text = 'Title';
  root.addView(title);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });
});
```

**Effect**: The title is shown below the status bar. After rotation or split screen, the edges taken up by the status bar and navigation bar change, and the padding is reset accordingly. After adding padding according to `systemBars`, the text at the top can be tapped.

## Corresponding Android API

`View.setOnApplyWindowInsetsListener(listener)`. The runtime installs this listener on the outermost view of the activity; every time the system dispatches insets it goes through it first, and this event is dispatched only when the value changed; the dispatch itself is handed unchanged to the view's default handling, and passes to child views as usual. JS doesn't install listeners on views and has no `onApplyWindowInsets` return value: how the insets are distributed to the views inside the activity is up to JS.

## See also

- [`windowInsets`](windowinsets.md): the current insets
- [`WindowInsets`](../window-insets.md)
- [`windowinsetsanimationprepare`](windowinsetsanimationprepare-event.md): the keyboard's animation is about to start
- [Avoid the system bars and display cutout](../../guides/window-insets.md)
