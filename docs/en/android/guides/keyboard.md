# Moving UI with the keyboard

When an input field gains focus, the soft keyboard slides up from the bottom and can cover part of your layout. This guide explains how to configure `softInputAdjust`, animate UI frame-by-frame with keyboard animations, and handle non-animated `insetschange` updates using `softInputAdjust` and the four animation events on [`Activity`](../api/activity.md), plus `insetschange` and `rootWindowInsets` on [`View`](../api/view.md).

Keyboard insets are read via `WindowInsets.getInsets(WindowInsetsType.ime())` in **native physical pixels (`px`)** and are `0` on all sides when closed. See [Avoiding system bars and cutouts](window-insets.md) for status and navigation bars.

## Recommended practices

- **Set `activity.softInputAdjust = 'resize'` and move views yourself.** This avoids unpredictable panning and lets you position or pad views smoothly in native `px`.
- **Track frames using `windowinsetsanimationprogress`.** Read each frame's insets from `ev.windowInsets`.
- **Handle non-animated changes in `View`'s `insetschange`.** Ignore `insetschange` while an animation is running (between `windowinsetsanimationprepare` and `windowinsetsanimationend`) so your UI does not jump to the final position on frame one.
- **Re-read `root.rootWindowInsets` in `windowinsetsanimationend`.** If an interactive back gesture dismisses part-way and snaps back open, re-applying the final `rootWindowInsets` aligns the UI properly.

## First example

Starting from an empty app: a chat layout with messages above and an input bar pinned above the keyboard as it slides up and down.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);

  // 1. Let JS position the input bar based on insets
  activity.softInputAdjust = 'resize';

  const root = new LinearLayout(activity);
  root.orientation = 'vertical';

  const messages = new TextView(activity);
  messages.text = 'Messages go here';
  messages.setPadding(dp(16), 0, dp(16), 0);

  const bar = new EditText(activity);
  bar.hint = 'Say something';
  bar.setSingleLine(true);
  bar.background = new ColorDrawable(Color.parseColor('#FFF2F3F5'));
  bar.setPadding(dp(16), 0, dp(16), 0);

  root.addView(messages, new LinearLayoutParams(LayoutParams.MATCH_PARENT, 0, 1));
  root.addView(bar, new LinearLayoutParams(LayoutParams.MATCH_PARENT, dp(56)));
  activity.setContentView(root);

  // 2. Apply insets in native px: lift the bar by the IME height above the nav bar
  /** @param {WindowInsets} insets */
  function place(insets) {
    const bars = insets.getInsets(WindowInsetsType.systemBars());
    const ime = insets.getInsets(WindowInsetsType.ime());
    root.setPadding(bars.left, bars.top, bars.right, bars.bottom);
    bar.translationY = -Math.max(0, ime.bottom - bars.bottom);
  }

  // 3. Drive frame-by-frame updates during keyboard animations
  let animating = false;
  activity.addEventListener('windowinsetsanimationprepare', () => {
    animating = true;
  });
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    if (ev.windowInsets !== null) place(ev.windowInsets);
  });
  activity.addEventListener('windowinsetsanimationend', () => {
    animating = false;
    if (root.rootWindowInsets !== null) place(root.rootWindowInsets);
  });

  // 4. Non-animated changes: initial layout, emoji panel switches
  root.addEventListener('insetschange', (ev) => {
    if (!animating) place(ev.insets);
  });
});
```

**Effect**

- Tapping the input bar slides the bar smoothly frame-by-frame above the keyboard.
- Dismissing the keyboard brings the bar back down.
- If you want the message list to shrink instead of being covered by the translated bar, set `root.setPadding(bars.left, bars.top, bars.right, Math.max(ime.bottom, bars.bottom))` in `place()` and keep `bar.translationY = 0`.

## `softInputAdjust` modes

`activity.softInputAdjust` controls how the window responds to the soft keyboard:

| Value | Behavior |
| --- | --- |
| `'unspecified'` | Default; chosen by the system |
| `'pan'` | System pans the window so the focused cursor stays visible |
| `'resize'` | Resizes or updates insets for the keyboard (recommended for custom tracking) |
| `'nothing'` | Neither pans nor resizes; insets still arrive via events |

Writing an unknown string logs a warning and leaves the value unchanged.

## Reading keyboard height

```js
root.addEventListener('insetschange', (ev) => {
  const ime = ev.insets.getInsets(WindowInsetsType.ime());
  console.log('keyboard bottom inset (px):', ime.bottom);
});
```

**Effect**: Logs the bottom inset occupied by the keyboard in native `px` (`0` when closed).

## Tracking keyboard animation frames

When the keyboard animates open or closed, events fire in this order:

| Order | Target | Event | State |
| --- | --- | --- | --- |
| 1 | `Activity` | `windowinsetsanimationprepare` | Animation is preparing to start |
| 2 | `View` | `insetschange` | Target insets updated |
| 3 | `Activity` | `windowinsetsanimationstart` | Animation starts; `lowerBound` and `upperBound` (native `px`) are ready |
| 4 | `Activity` | `windowinsetsanimationprogress` | Each frame; read insets from `ev.windowInsets` |
| 5 | `Activity` | `windowinsetsanimationend` | Animation ended |

All four animation events share the same [`WindowInsetsAnimation`](../api/window-insets-animation.md) instance:

```js
activity.addEventListener('windowinsetsanimationstart', (ev) => {
  const a = ev.animation;
  if (a === null || (a.typeMask & WindowInsetsType.ime()) === 0) return;
  const height = a.upperBound === null ? 0 : a.upperBound.bottom;
  console.log('keyboard animation ms:', a.durationMillis, 'height px:', height);
});
```

## Showing and hiding the keyboard programmatically

Use `showSoftInput(view)` and `hideSoftInput(view?)` on [`Activity`](../api/activity.md):

```js
field.requestFocus();
activity.showSoftInput(field);

// Hide keyboard
activity.hideSoftInput(field);
field.clearFocus();
```

To prevent the keyboard from opening automatically on focus, set `showSoftInputOnFocus = false` on the `EditText`. See [Building a text input](text-input.md).

## See also

- [`Activity`](../api/activity.md): `softInputAdjust`, `showSoftInput()`, `hideSoftInput()`
- [`WindowInsetsAnimation`](../api/window-insets-animation.md)
- [`WindowInsetsAnimationEvent`](../api/window-insets-animation-event.md), [`WindowInsetsAnimationProgressEvent`](../api/window-insets-animation-progress-event.md)
- [`WindowInsets`](../api/window-insets.md), [`WindowInsetsType`](../api/window-insets-type.md)
- [Avoiding system bars and cutouts](window-insets.md)
- [Building a text input](text-input.md)
