# Building overlays and menus with views

This guide explains how to build view-based overlays on top of an activity: centered dialogs, bottom sheets, anchored dropdown menus, and auto-dismissing banners, including tap-outside dismissal, Back dismissal, and TalkBack focus containment. It uses [`FrameLayout`](../api/frame-layout.md), [`View`](../api/view.md), and `handlesBack` / `back` on [`Activity`](../api/activity.md).

Overlays are simply views added later to the root `FrameLayout` so they draw above existing content and receive touch events first.

## Recommended practices

- **Use a `FrameLayout` as your activity's root view.** Keep main content as the first child and add/remove overlays on top.
- **Split an overlay into a scrim and a panel.** The scrim fills the screen with a translucent color to catch outside taps; the panel inside uses `FrameLayoutParams` gravity to center or dock at the bottom.
- **Set `handlesBack = true` while open and close in `back`**, restoring `handlesBack` when closed.
- **Contain TalkBack inside the overlay**: set `importantForAccessibility = 'noHideDescendants'` on background content and `accessibilityPaneTitle` on the overlay, then restore `'auto'` on close.
- **Guard `open()` and `close()` with a state flag** to avoid duplicate additions or removals.

## First example

Starting from an empty app: tapping "Delete" opens a centered confirmation dialog dismissed by "Cancel", outside taps, or Back.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new FrameLayout(activity);

  const content = new LinearLayout(activity);
  content.orientation = 'vertical';
  content.setPadding(dp(24), dp(80), dp(24), 0);
  const remove = new TextView(activity);
  remove.text = 'Delete';
  remove.setTextSize(0, dp(20));
  remove.setPadding(0, dp(16), 0, dp(16));
  remove.isClickable = true;
  content.addView(remove);
  root.addView(content, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

  const overlay = new FrameLayout(activity);
  overlay.background = new ColorDrawable(Color.argb(102, 0, 0, 0));
  overlay.isClickable = true;
  overlay.accessibilityPaneTitle = 'Delete this item?';

  const panel = new LinearLayout(activity);
  panel.orientation = 'vertical';
  panel.background = new ColorDrawable(Color.WHITE);
  panel.isClickable = true;
  panel.setPadding(dp(24), dp(24), dp(24), dp(8));

  const message = new TextView(activity);
  message.text = 'Delete this item? This action cannot be undone.';

  const actions = new LinearLayout(activity);
  actions.orientation = 'horizontal';
  const actionsLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  actionsLp.topMargin = dp(16);

  const spacer = new View(activity);
  const spacerLp = new LinearLayoutParams(0, 1, 1);

  const cancel = new TextView(activity);
  cancel.text = 'Cancel';
  cancel.isClickable = true;
  cancel.setPadding(0, dp(12), dp(24), dp(12));

  const confirm = new TextView(activity);
  confirm.text = 'Delete';
  confirm.isClickable = true;
  confirm.setTextColor(Color.parseColor('#FFD32F2F'));
  confirm.setPadding(0, dp(12), 0, dp(12));

  actions.addView(spacer, spacerLp);
  actions.addView(cancel);
  actions.addView(confirm);
  panel.addView(message);
  panel.addView(actions, actionsLp);

  const panelLp = new FrameLayoutParams(dp(280), LayoutParams.WRAP_CONTENT, Gravity.CENTER);
  overlay.addView(panel, panelLp);

  let isOpen = false;
  function open() {
    if (isOpen) return;
    isOpen = true;
    root.addView(overlay, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
    activity.handlesBack = true;
    content.importantForAccessibility = 'noHideDescendants';
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.removeView(overlay);
    activity.handlesBack = false;
    content.importantForAccessibility = 'auto';
  }

  remove.addEventListener('click', open);
  overlay.addEventListener('click', close);
  cancel.addEventListener('click', close);
  confirm.addEventListener('click', () => {
    console.log('Deleted');
    close();
  });
  activity.addEventListener('back', close);

  activity.setContentView(root);
});
```

**Effect**

- Tapping "Delete" dims the screen and centers a white dialog card.
- Tapping "Cancel", tapping the scrim, or pressing Back closes the dialog.
- While open, TalkBack stays confined inside the dialog.

## Closing with Back

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  const overlay = new FrameLayout(activity);
  overlay.background = new ColorDrawable(Color.argb(102, 0, 0, 0));
  activity.setContentView(root);

  let overlayOpen = false;
  /** @type {View[]} */
  const pages = [];
  const syncBack = () => {
    activity.handlesBack = overlayOpen || pages.length > 0;
  };

  activity.addEventListener('back', () => {
    if (overlayOpen) {
      overlayOpen = false;
      root.removeView(overlay);
    } else {
      const top = pages.pop();
      if (top !== undefined) root.removeView(top);
    }
    syncBack();
  });

  overlayOpen = true;
  root.addView(overlay, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
  syncBack();
});
```

**Effect**: Pressing Back closes the overlay first, then pops any remaining navigation pages, and finally resets `handlesBack = false` so the system handles subsequent Back presses.

## Keeping TalkBack inside the overlay

While an overlay is open, hide background content from accessibility services:

```js
content.importantForAccessibility = 'noHideDescendants';
overlay.accessibilityPaneTitle = 'Choose payment method';
root.addView(overlay, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
```

And restore on close:

```js
root.removeView(overlay);
content.importantForAccessibility = 'auto';
```

**Effect**: TalkBack cannot navigate to obscured views and announces `accessibilityPaneTitle` when the overlay opens.

## Fading in and out

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  const overlay = new FrameLayout(activity);
  overlay.background = new ColorDrawable(Color.argb(102, 0, 0, 0));
  activity.setContentView(root);

  let isOpen = true;
  overlay.alpha = 0;
  root.addView(overlay, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
  await overlay.animate({ alpha: 1 }, { duration: 150 });

  const finished = await overlay.animate({ alpha: 0 }, { duration: 150 });
  if (isOpen) {
    isOpen = false;
    root.removeView(overlay);
  }
  console.log(finished);
});
```

**Effect**: The overlay fades in over 150 ms, then fades out over 150 ms before removal.

## Bottom sheet

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new FrameLayout(activity);

  const overlay = new FrameLayout(activity);
  overlay.background = new ColorDrawable(Color.argb(102, 0, 0, 0));

  const panel = new LinearLayout(activity);
  panel.orientation = 'vertical';
  panel.background = new ColorDrawable(Color.WHITE);
  panel.isClickable = true;
  panel.setPadding(0, dp(16), 0, dp(16));

  const item = new TextView(activity);
  item.text = 'Share';
  item.setPadding(dp(24), dp(12), dp(24), dp(12));
  panel.addView(item);

  overlay.addView(
    panel,
    new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT, Gravity.BOTTOM),
  );
  activity.setContentView(root);

  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    panel.setPadding(0, dp(16), 0, dp(16) + bars.bottom);
  });

  overlay.alpha = 0;
  panel.translationY = dp(48);
  root.addView(overlay, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
  await Promise.all([
    overlay.animate({ alpha: 1 }, { duration: 200 }),
    panel.animate({ translationY: 0 }, { duration: 200 }),
  ]);
});
```

**Effect**: The scrim fades in while the bottom sheet slides up from `48 dp` (converted to native `px`), padded above the navigation bar.

## Anchoring a menu to a button

Use laid-out native `px` bounds (`left`, `top`, `height`) to position the menu inside the `FrameLayout`:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new FrameLayout(activity);

  const content = new LinearLayout(activity);
  content.orientation = 'vertical';
  content.setPadding(dp(24), dp(80), dp(24), 0);

  const more = new TextView(activity);
  more.text = 'More';
  more.isClickable = true;
  content.addView(more);
  root.addView(content, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

  const overlay = new FrameLayout(activity);
  overlay.background = new ColorDrawable(Color.TRANSPARENT);
  overlay.isClickable = true;

  const menu = new LinearLayout(activity);
  menu.orientation = 'vertical';
  menu.background = new ColorDrawable(Color.WHITE);
  menu.elevation = dp(4);
  menu.isClickable = true;
  for (const label of ['Rename', 'Move', 'Delete']) {
    const item = new TextView(activity);
    item.text = label;
    item.setPadding(dp(16), dp(12), dp(16), dp(12));
    menu.addView(item);
  }
  const menuLp = new FrameLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  overlay.addView(menu, menuLp);

  let menuOpen = false;
  more.addEventListener('click', () => {
    if (menuOpen) return;
    menuOpen = true;
    menuLp.leftMargin = content.left + more.left;
    menuLp.topMargin = content.top + more.top + more.height;
    menu.layoutParams = menuLp;
    root.addView(overlay, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
  });
  overlay.addEventListener('click', () => {
    if (!menuOpen) return;
    menuOpen = false;
    root.removeView(overlay);
  });

  activity.setContentView(root);
});
```

**Effect**: Tapping "More" displays the menu aligned beneath it; tapping anywhere outside closes it.

## Auto-dismissing banner

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new FrameLayout(activity);
  activity.setContentView(root);

  const hint = new TextView(activity);
  hint.text = 'Copied';
  hint.setTextColor(Color.WHITE);
  hint.background = new ColorDrawable(Color.parseColor('#FF323232'));
  hint.setPadding(dp(16), dp(12), dp(16), dp(12));
  hint.accessibilityLiveRegion = 'polite';

  const lp = new FrameLayoutParams(
    LayoutParams.WRAP_CONTENT,
    LayoutParams.WRAP_CONTENT,
    Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM,
  );
  lp.bottomMargin = dp(64);
  root.addView(hint, lp);

  let attached = true;
  const wait = application.accessibilityManager.getRecommendedTimeoutMillis(3000, ['text']);
  setTimeout(() => {
    if (attached) {
      attached = false;
      root.removeView(hint);
    }
  }, wait);
});
```

**Effect**: Displays a "Copied" pill near the bottom without blocking touches behind it and removes it after the accessibility-recommended timeout.

## See also

- [`FrameLayout`](../api/frame-layout.md)
- [`View`](../api/view.md)
- [`Activity`](../api/activity.md): `handlesBack` and `back`
- [`AccessibilityManager`](../api/accessibility-manager.md): `getRecommendedTimeoutMillis()`
- [Handling Back and back gestures](back.md)
- [Making UI accessible to TalkBack](accessibility.md)
- [Arranging views with layout containers](layouts.md)
