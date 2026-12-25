# Building dialogs and menus from views

This guide covers how to build overlays from views at the top level of an activity: a centered dialog, a panel rising from the bottom, a menu popping up next to a button, a hint that disappears on its own after a while, and also how to close on a tap outside, close on back, and keep the screen reader inside the overlay. It uses [`FrameLayout`](../api/frame-layout.md), [`View`](../api/view.md)'s [`layout`](../api/view/layout.md) and [`animate()`](../api/view/animate.md), and an activity's [`handlesBack`](../api/activity/handlesback.md) and [`back`](../api/activity/back-event.md) event.

An overlay is just a few views added to the activity's root view afterward: they are drawn on top of the original content, and also receive touches first.

## Recommended practice

- **Use a `FrameLayout` as the root of the activity.** The original content is its first child; when an overlay opens it is added after, covering the content, and when it closes it is removed.
- **Make the overlay two layers: a scrim and a panel.** The scrim fills the whole activity and is translucent, and tapping it closes the overlay; the panel sits inside the scrim and is placed at the center or the bottom by `layout.gravity`.
- **When opening, set `handlesBack` to `true` and close the overlay in `back`**; after closing, set it back as the activity requires. When the user presses back, the overlay closes first, and the user doesn't leave the activity directly.
- **When opening, keep the screen reader inside the overlay**: write `importantForAccessibility = 'noHideDescendants'` on the content behind, and write `accessibilityPaneTitle` on the overlay; change them back when closing.
- **Write open and close as functions**, and have the several entry points (the scrim, buttons, back) all call the same close function.

## A first example

Starting from a blank app: a "Delete" on the activity, and tapping it pops up a centered confirmation box. Tapping "Cancel", tapping outside the box, and pressing back can all close it.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();

  const content = new LinearLayout();
  content.orientation = 'vertical';
  content.paddingStart = 24;
  const remove = new TextView();
  remove.text = 'Delete';
  remove.textSize = 20;
  remove.paddingTop = 16;
  remove.paddingBottom = 16;
  content.addView(remove);
  root.addView(content);

  const overlay = new FrameLayout();
  overlay.background = new ColorDrawable('#00000066');
  overlay.accessibilityPaneTitle = 'Delete this record?';

  const panel = new LinearLayout();
  panel.orientation = 'vertical';
  panel.background = new ColorDrawable('#ffffff');
  panel.isClickable = true;
  panel.layout = { width: 280, height: 'wrapContent', gravity: ['centerHorizontal', 'centerVertical'] };
  panel.paddingTop = 24;
  panel.paddingBottom = 8;
  panel.paddingStart = 24;
  panel.paddingEnd = 24;

  const message = new TextView();
  message.text = 'Delete this record? It cannot be restored after deletion.';
  const actions = new LinearLayout();
  actions.gravity = ['end'];
  actions.layout = { width: 'matchParent', height: 'wrapContent', margin: { top: 16 } };
  const cancel = new TextView();
  cancel.text = 'Cancel';
  cancel.paddingTop = 12;
  cancel.paddingBottom = 12;
  cancel.paddingEnd = 24;
  const confirm = new TextView();
  confirm.text = 'Delete';
  confirm.textColor = '#d32f2f';
  confirm.paddingTop = 12;
  confirm.paddingBottom = 12;
  actions.addView(cancel);
  actions.addView(confirm);
  panel.addView(message);
  panel.addView(actions);
  overlay.addView(panel);

  function open() {
    if (overlay.parent !== null) return;
    root.addView(overlay);
    activity.handlesBack = true;
    content.importantForAccessibility = 'noHideDescendants';
  }

  function close() {
    if (overlay.parent === null) return;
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

  activity.contentView = root;
});
```

**Effect**

- Tapping "Delete" covers the whole activity with a layer of translucent black, with a white box 280 dp wide at the center: the message on top, and "Cancel" and a red "Delete" at the bottom right.
- Tapping "Cancel", tapping the black area outside the white box, or pressing the back key or using the back gesture closes the box and returns to the original activity.
- Tapping "Delete" in the box prints "Deleted" to the console and closes the box.
- While the box is open, the screen reader can't reach the "Delete" behind it and stays inside the box.

What each part does:

- `overlay` has no `layout` written, so in a `FrameLayout` it fills the whole `root` by default, and its background is the scrim. `'#00000066'` is black with alpha `66` (about 40%); see [Colors](../api/colors.md).
- `overlay` listens for `click`, so touches that land on the scrim are taken by it and don't reach the content behind.
- `panel.isClickable = true`: a tap on an empty part of the white box is taken by the box and doesn't fall through to the scrim and close the box.
- `open()` and `close()` check first at the start, so calling them repeatedly causes no error: removing a view that is no longer there throws `NotFoundError`.

To try one of the sections below on its own, first write these lines and then append that section's code after them:

```js
const root = new FrameLayout();
const content = new LinearLayout();
root.addView(content);
const overlay = new FrameLayout();
overlay.background = new ColorDrawable('#00000066');
const panel = new LinearLayout();
panel.orientation = 'vertical';
panel.background = new ColorDrawable('#ffffff');
panel.isClickable = true;
overlay.addView(panel);
```

## Closing with the back key

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.contentView = root;

  /** @type {View[]} */
  const pages = [];
  const syncBack = () => {
    activity.handlesBack = overlay.parent !== null || pages.length > 0;
  };

  activity.addEventListener('back', () => {
    if (overlay.parent !== null) {
      root.removeView(overlay);
    } else {
      const top = pages.pop();
      if (top !== undefined) root.removeView(top);
    }
    syncBack();
  });

  root.addView(overlay);
  syncBack();
});
```

**Effect**: When the overlay is open, pressing back closes the overlay first; when the app's own page stack still has pages, pressing back goes back one level; when there are none left, `handlesBack` returns to `false`, and the next back press is handled by the system.

- The system needs to know who handles this back before the user starts going back, so change `handlesBack` to the right value right after opening or closing the overlay; you can't wait and decide inside `back`.
- When `handlesBack` is `true`, pressing the back key dispatches `back`, and the app doesn't leave the foreground.
- For all the back events and for animating along with the back gesture, see [Handling the back key and the back gesture](back.md).

## Keeping the screen reader inside the overlay

The overlay covers the content behind it, but the screen reader (TalkBack) can still reach the covered views. When opening:

```js
content.importantForAccessibility = 'noHideDescendants';
overlay.accessibilityPaneTitle = 'Choose a payment method';
root.addView(overlay);
```

When closing:

```js
root.removeView(overlay);
content.importantForAccessibility = 'auto';
```

**Effect**

- After opening, `content` and the views inside it disappear from the screen reader, which stays inside the overlay; after switching back to `'auto'` they can be reached again.
- When the overlay appears, the screen reader says the title written in [`accessibilityPaneTitle`](../api/view/accessibilitypanetitle.md); when it disappears, the screen reader says the title of the activity's window.

The default of [`importantForAccessibility`](../api/view/importantforaccessibility.md) is `'auto'`; if you have written another value on `content`, switch back to that value when closing. For details, see [Making the screen reader read your interface correctly](accessibility.md#when-an-overlay-pops-up).

## Fading in and out

```js
application.addEventListener('activitycreate', async (e) => {
  e.activity.contentView = root;

  overlay.alpha = 0;
  root.addView(overlay);
  await overlay.animate({ alpha: 1 }, { duration: 150 });

  const finished = await overlay.animate({ alpha: 0 }, { duration: 150 });
  if (overlay.parent === root) root.removeView(overlay);
  console.log(finished);
});
```

**Effect**: The overlay goes from transparent to opaque in 150 milliseconds, then fades out and is removed in 150 milliseconds. The console prints `true`.

- Call `animate()` after the view has been put into an activity; while free, it rejects with `InvalidStateError`. So call `addView()` first, and animate afterward.
- When fading out, wait for the animation to finish before removing the view, or it becomes invisible before the animation has played. When an animation is interrupted (by another call to `animate()`, for example), the Promise resolves `false`, and the view is removed all the same, so check before removing that it is still there.
- The animation duration is multiplied by the system's "animation duration scale"; see [`animate()`](../api/view/animate.md).

## A panel rising from the bottom

```js
panel.layout = { width: 'matchParent', height: 'wrapContent', gravity: ['bottom'] };
panel.paddingTop = 16;
panel.paddingBottom = 16;
const item = new TextView();
item.text = 'Share';
item.paddingTop = 12;
item.paddingBottom = 12;
item.paddingStart = 24;
panel.addView(item);

application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  activity.contentView = root;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    panel.paddingBottom = 16 + insets.systemBars.bottom;
  });

  overlay.alpha = 0;
  panel.translationY = 48;
  root.addView(overlay);
  await Promise.all([
    overlay.animate({ alpha: 1 }, { duration: 200 }),
    panel.animate({ translationY: 0 }, { duration: 200 }),
  ]);
});
```

**Effect**: The scrim fades in, and at the same time the white panel rises from 48 dp below to sit against the bottom edge of the screen. The panel is as wide as the screen, and its bottom padding includes the height of the navigation bar, so the last item isn't covered by the navigation bar.

- `gravity: ['bottom']` makes the panel stick to the bottom edge inside the scrim.
- [`translationY`](../api/view/translationy.md) only changes where it is drawn, not the laid-out position; at the end of the animation it is 0, and the panel is back at the position layout gave it.

## A menu popping up next to a button

The menu should appear right below some button, and the button and the menu aren't in the same parent. Work out the menu's margin from the positions of the two in the window:

```js
const more = new TextView();
more.text = 'More';
content.addView(more);

const menu = new LinearLayout();
menu.orientation = 'vertical';
menu.background = new ColorDrawable('#ffffff');
menu.isClickable = true;
for (const label of ['Rename', 'Move', 'Delete']) {
  const item = new TextView();
  item.text = label;
  item.paddingTop = 12;
  item.paddingBottom = 12;
  item.paddingStart = 16;
  item.paddingEnd = 16;
  menu.addView(item);
}
overlay.background = new ColorDrawable('#00000000');
overlay.addView(menu);

more.addEventListener('click', () => {
  const at = more.locationInWindow;
  const base = root.locationInWindow;
  const size = more.frame;
  if (at === null || base === null || size === null) return;
  menu.layout = {
    width: 'wrapContent',
    height: 'wrapContent',
    margin: { start: at.x - base.x, top: at.y - base.y + size.height },
  };
  root.addView(overlay);
});
overlay.addEventListener('click', () => {
  root.removeView(overlay);
});
```

**Effect**: After `root` is put into an activity, tapping "More" makes the menu appear right below it, with its left edge aligned to it; tapping anywhere outside the menu closes the menu. Here the scrim is fully transparent and is only used to catch "tap outside".

- [`locationInWindow`](../api/view/locationinwindow.md) is the position of the view's top-left corner in the window (dp). Subtracting the positions of two views gives the distance of one relative to the other.
- `menu` is in `overlay`, a `FrameLayout`, and without `gravity` it sticks to the top-left, so its margin is its distance from `overlay`'s top-left corner. `overlay` fills `root`, so its top-left corner coincides with `root`'s.
- Here `margin.start` is treated as the distance from the left, which only holds in left-to-right languages. In right-to-left languages start is on the right, and you have to compute it by subtracting the button's right edge from `root`'s width.
- When the menu is near the bottom edge of the screen and doesn't fit, you can first use [`measure()`](../api/view/measure.md) to measure how tall the menu is, and place it above the button.

## A hint that disappears on its own after a while

A line of hint appears at the bottom of the activity and goes away by itself after a few seconds:

```js
application.addEventListener('activitycreate', (e) => {
  e.activity.contentView = root;

  const hint = new TextView();
  hint.text = 'Copied';
  hint.textColor = '#ffffff';
  hint.background = new ColorDrawable('#323232');
  hint.paddingTop = 12;
  hint.paddingBottom = 12;
  hint.paddingStart = 16;
  hint.paddingEnd = 16;
  hint.layout = { width: 'wrapContent', height: 'wrapContent', gravity: ['centerHorizontal', 'bottom'], margin: { bottom: 64 } };
  hint.accessibilityLiveRegion = 'polite';
  root.addView(hint);

  const wait = application.accessibilityManager.getRecommendedTimeoutMillis(3000, ['text']);
  setTimeout(() => {
    if (hint.parent === root) root.removeView(hint);
  }, wait);
});
```

**Effect**: 64 dp up from the bottom of the activity, horizontally centered, a "Copied" with a dark gray background and white text appears, and disappears after 3 seconds.

- The hint doesn't block the content behind it: it doesn't listen for `click` and has no scrim, so the content behind can be tapped as usual.
- [`getRecommendedTimeoutMillis()`](../api/accessibility-manager/getrecommendedtimeoutmillis.md) returns a duration longer than 3000 milliseconds when the user has adjusted "Time to take action" in the accessibility settings; when they haven't, it returns 3000 as is.
- With [`accessibilityLiveRegion`](../api/view/accessibilityliveregion.md) written as `'polite'`, the screen reader says this hint after it finishes what it is reading.
- The hint is a view in the activity and is only shown in this activity.

## See also

- [`FrameLayout`](../api/frame-layout.md): the container for stacking layers
- [`View`: `layout`](../api/view/layout.md): where the overlay and the panel are placed
- [`Activity`: `handlesBack`](../api/activity/handlesback.md), [`back`](../api/activity/back-event.md)
- [`importantForAccessibility`](../api/view/importantforaccessibility.md), [`accessibilityPaneTitle`](../api/view/accessibilitypanetitle.md)
- [`animate()`](../api/view/animate.md): fading in and out and rising
- [Handling the back key and the back gesture](back.md)
- [Making the screen reader read your interface correctly](accessibility.md)
- [Laying out with layout containers](layouts.md)
