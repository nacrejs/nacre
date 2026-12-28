# Avoiding system bars and cutouts

This guide explains how to keep UI content clear of the status bar, navigation bar, and display cutouts while letting backgrounds extend edge-to-edge. It uses the `insetschange` event and `rootWindowInsets` on [`View`](../api/view.md), [`WindowInsets`](../api/window-insets.md), [`WindowInsetsType`](../api/window-insets-type.md), [`Insets`](../api/insets.md), and [`WindowInsetsController`](../api/window-insets-controller.md).

Activity content draws edge-to-edge behind system bars by default. Read window insets and apply view padding yourself; all inset values and view padding are in **native physical pixels (`px`)**.

## Recommended practices

- **Listen for `insetschange` on your root view and query `ev.insets.getInsets(...)`.** Inside `activitycreate`, before layout attaches the window, `rootWindowInsets` may still be `null`; once attached, `insetschange` fires (and you can call `root.requestApplyInsets()` after `setContentView()` to trigger a pass).
- **Never hardcode status or navigation bar heights.** They vary across devices, orientations, and multi-window modes; always apply the measured `px` insets.
- **Let backgrounds bleed edge-to-edge and pad the content.** Apply insets via `setPadding()` on views with backgrounds so colors fill under the bars while text stays in the safe area.
- **Include `WindowInsetsType.displayCutout()` in landscape.** Combine masks as `WindowInsetsType.systemBars() | WindowInsetsType.displayCutout()` to clear both system bars and camera cutouts.
- **Re-apply full padding on each event rather than accumulating.**

## First example

Starting from an empty app: a top header and bottom footer whose backgrounds reach screen edges while text clears the status and navigation bars.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);

  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  root.background = new ColorDrawable(Color.WHITE);

  const header = new TextView(activity);
  header.text = 'Orders';
  header.setTextSize(0, dp(20));
  header.background = new ColorDrawable(Color.parseColor('#FFE3F2FD'));

  const body = new TextView(activity);
  body.text = 'Page content here';
  body.setPadding(dp(16), dp(16), dp(16), dp(16));

  const footer = new TextView(activity);
  footer.text = 'Checkout';
  footer.setTextSize(0, dp(18));
  footer.gravity = Gravity.CENTER_HORIZONTAL;
  footer.background = new ColorDrawable(Color.parseColor('#FFEEEEEE'));

  root.addView(header, new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  root.addView(body, new LinearLayoutParams(LayoutParams.MATCH_PARENT, 0, 1));
  root.addView(footer, new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  activity.setContentView(root);

  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    root.setPadding(bars.left, 0, bars.right, 0);
    header.setPadding(dp(16), bars.top + dp(12), dp(16), dp(12));
    footer.setPadding(dp(16), dp(12), dp(16), bars.bottom + dp(12));
  });
});
```

**Effect**

- The light-blue header fills to the very top edge while its text sits below the status bar.
- The footer fills to the bottom edge while its label sits above the navigation bar.
- The body fills the space in between.

## When insets arrive and change

| Moment | `root.rootWindowInsets` | `insetschange` |
| --- | --- | --- |
| Inside `activitycreate` before attachment | `null` | Not dispatched yet |
| Once attached and dispatched | [`WindowInsets`](../api/window-insets.md) instance | Dispatched to listening views |
| Rotation, split-screen, bar toggle, or keyboard change | Updated snapshot | Dispatched again |

Call `root.requestApplyInsets()` to request an explicit re-dispatch when needed.

## Avoiding cutouts in landscape

Combine `WindowInsetsType.systemBars() | WindowInsetsType.displayCutout()`:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new LinearLayout(activity);
  root.orientation = 'vertical';

  const title = new TextView(activity);
  title.text = 'Safe in landscape too';
  title.setTextSize(0, dp(24));
  root.addView(title);
  activity.setContentView(root);

  const safeMask = WindowInsetsType.systemBars() | WindowInsetsType.displayCutout();
  root.addEventListener('insetschange', (ev) => {
    const safe = ev.insets.getInsets(safeMask);
    root.setPadding(safe.left, safe.top, safe.right, safe.bottom);
  });
});
```

**Effect**: Clears status and navigation bars in portrait as well as side camera cutouts in landscape.

## Keeping edge drags away from system gestures

With gesture navigation, screen edges reserve space for system back/home gestures. Read them with `WindowInsetsType.systemGestures()`:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new LinearLayout(activity);
  root.orientation = 'vertical';

  const track = new View(activity);
  track.background = new ColorDrawable(Color.parseColor('#FFBBDEFB'));
  const trackLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, dp(48));
  root.addView(track, trackLp);
  activity.setContentView(root);

  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    const gestures = ev.insets.getInsets(WindowInsetsType.systemGestures());
    root.setPadding(0, bars.top, 0, 0);
    const edge = Math.max(gestures.left, gestures.right);
    trackLp.setMargins(edge, 0, edge, 0);
    track.layoutParams = trackLp;
  });
});
```

**Effect**: Insets the horizontal bar on both left and right by the system gesture width (in native `px`) so dragging does not conflict with edge Back gestures.

## Fullscreen: hiding system bars

For immersive media views, use [`activity.windowInsetsController`](../api/window-insets-controller.md):

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  root.background = new ColorDrawable(Color.BLACK);
  activity.setContentView(root);

  const ic = activity.windowInsetsController;
  if (ic) {
    ic.systemBarsBehavior = 'showTransientBarsBySwipe';
    ic.hide(WindowInsetsType.systemBars());
  }

  root.addEventListener('insetschange', (ev) => {
    const visible = ev.insets.isVisible(WindowInsetsType.statusBars());
    console.log(visible ? 'status bar visible' : 'status bar hidden');
  });
});
```

Call `ic.show(WindowInsetsType.systemBars())` to show them again, or pass `WindowInsetsType.statusBars()` / `WindowInsetsType.navigationBars()` individually.

## Dark system bar icons on light backgrounds

Use `setSystemBarsAppearance(appearance, mask)` and update on `configurationchange` when dark mode toggles:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  activity.setContentView(root);

  const apply = () => {
    const night = activity.configuration.isNightModeActive;
    root.background = new ColorDrawable(night ? Color.parseColor('#FF121212') : Color.parseColor('#FFFAFAFA'));
    const ic = activity.windowInsetsController;
    if (ic) {
      const mask = ['lightStatusBars', 'lightNavigationBars'];
      ic.setSystemBarsAppearance(night ? [] : mask, mask);
    }
  };
  apply();
  activity.addEventListener('configurationchange', apply);
});
```

**Effect**: Status bar icons and navigation bar render dark on light backgrounds and switch back to light in dark mode.

## When the soft keyboard appears

Read keyboard insets with `ev.insets.getInsets(WindowInsetsType.ime())` (all zeros when closed). See [Moving UI with the keyboard](keyboard.md) for resize behavior and frame-by-frame keyboard animation.

## See also

- [`WindowInsets`](../api/window-insets.md)
- [`WindowInsetsType`](../api/window-insets-type.md)
- [`WindowInsetsEvent`](../api/window-insets-event.md)
- [`Insets`](../api/insets.md)
- [`WindowInsetsController`](../api/window-insets-controller.md)
- [Units](../api/units.md): native `px` and `activity.density`
- [Moving UI with the keyboard](keyboard.md)
