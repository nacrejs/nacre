# Handling Back and back gestures

This guide explains how to intercept Back button presses and back gestures in JS: popping your own in-app view stack and animating alongside predictive back gestures. It uses `handlesBack`, `back`, `backstart`, `backprogress`, and `backcancel` on [`Activity`](../api/activity.md), together with [`BackEvent`](../api/back-event.md).

Users trigger Back either by pressing the Back button or by swiping inward from the left or right screen edge. Both are referred to as "Back" below.

## Recommended practices

- **Set `handlesBack = true` whenever there is something to pop, and `false` otherwise.** Android needs to know who owns Back before the gesture begins, so keep `handlesBack` in sync whenever your view stack or overlay state changes.
- **Pop a layer in `back`.** `back` fires when the user completes Back (releasing a committed swipe or pressing the Back button).
- **For predictive back animations, update in `backprogress` and finish in `back` / `backcancel`.** Button presses do not emit `backprogress`, so your `back` handler must animate cleanly from any position.
- **Reset `handlesBack = false` at the home screen** so the system can leave or close the app on the next Back.

## First example

Starting from an empty app: tapping the home screen pushes a detail view, and Back pops it.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);

  const root = new FrameLayout(activity);

  const home = new TextView(activity);
  home.text = 'Home: tap to open detail';
  home.setTextSize(0, dp(20));
  home.setPadding(dp(24), dp(80), dp(24), 0);
  home.isClickable = true;
  root.addView(home, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

  /** @type {View[]} */
  const stack = [];

  /** @param {View} page */
  function push(page) {
    page.background = new ColorDrawable(Color.WHITE);
    root.addView(page, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
    stack.push(page);
    activity.handlesBack = true;
  }

  function pop() {
    const page = stack.pop();
    if (page !== undefined) root.removeView(page);
    activity.handlesBack = stack.length > 0;
  }

  home.addEventListener('click', () => {
    const detail = new TextView(activity);
    detail.text = 'Detail: press Back to return';
    detail.setTextSize(0, dp(20));
    detail.setPadding(dp(24), dp(80), dp(24), 0);
    push(detail);
  });

  activity.addEventListener('back', pop);
  activity.setContentView(root);
});
```

**Effect**

- Tapping Home overlays the detail view on top.
- Pressing Back or swiping Back removes the detail view and returns to Home while staying in the foreground.
- Pressing Back again on Home lets the system handle it because `handlesBack` is `false`.

## Events dispatched during Back

When `handlesBack` is `true`, the activity dispatches these events (none are dispatched when `handlesBack` is `false`):

| User action | Events |
| --- | --- |
| Press Back button | `backstart`, `back` (Android 14+); no `backprogress` |
| Swipe inward from an edge and release | `backstart`, zero or more `backprogress`, `back` (Android 14+) |
| Swipe inward, then slide back to edge and release | `backstart`, zero or more `backprogress`, `backcancel` (Android 14+) |

`backstart` and `backprogress` deliver [`BackEvent`](../api/back-event.md):

| Field | Meaning |
| --- | --- |
| `progress` | Gesture progress from 0 to 1 |
| `touchX`, `touchY` | Finger position in the window in **native `px`**, or `null` when triggered by the Back button |
| `swipeEdge` | Edge where the gesture began: `'left'`, `'right'`, or `'none'` |

`back` and `backcancel` are plain [`Event`](../api/event.md) objects.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backstart', (ev) => {
    console.log('back start', ev.swipeEdge, ev.touchX, ev.touchY);
  });
  activity.addEventListener('back', () => console.log('back complete'));
  activity.addEventListener('backcancel', () => console.log('back canceled'));
});
```

**Effect**

- Back button press logs `back start none null null` followed by `back complete`.
- Left-edge swipe and release logs `back start left` with native `px` coordinates followed by `back complete`.
- Sliding back to the edge logs `back start left …` followed by `back canceled`.

Key points:

- These events are not cancelable; ownership is decided beforehand by `handlesBack`.
- Android 13 and earlier only dispatch `back` without `backstart`, `backprogress`, or `backcancel`, so your `back` handler should always work on its own.

## Animating with a back gesture

Translate the top view during `backprogress`, animate off-screen on `back`, and animate back to `0` on `backcancel`:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new FrameLayout(activity);

  const home = new TextView(activity);
  home.text = 'Home';
  home.setPadding(dp(24), dp(80), dp(24), 0);
  root.addView(home, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

  const detail = new TextView(activity);
  detail.text = 'Detail: swipe right from left edge';
  detail.setPadding(dp(24), dp(80), dp(24), 0);
  detail.background = new ColorDrawable(Color.WHITE);
  root.addView(detail, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

  activity.setContentView(root);
  activity.handlesBack = true;

  activity.addEventListener('backprogress', (ev) => {
    // Shift right by up to 120 dp converted to native px
    detail.translationX = ev.progress * dp(120);
  });
  activity.addEventListener('backcancel', () => {
    detail.animate({ translationX: 0 }, { duration: 150 });
  });
  activity.addEventListener('back', async () => {
    const width = detail.width > 0 ? detail.width : dp(400);
    await detail.animate({ translationX: width }, { duration: 200 });
    root.removeView(detail);
    activity.handlesBack = false;
  });
});
```

**Effect**

- Swiping inward shifts the detail view to the right, revealing Home underneath.
- Releasing slides it off the right edge and removes it.
- Sliding back to the edge animates it back to its resting position.
- Pressing the Back button skips `backprogress` and slides it out cleanly from `0`.

## Closing overlays with Back

Overlays such as dialogs and bottom sheets are built from views too. Set `handlesBack = true` while an overlay is open, close it in `back`, and restore `handlesBack` based on any remaining navigation stack; see [Building overlays and menus with views](overlays.md).

## When JS does not intercept Back

When `handlesBack` is `false` (the default), the system handles Back and no back events fire on the activity:

- If the activity finishes, `application` dispatches `activitydestroy`.
- On Android 12+, pressing Back on the root launcher activity moves the app to the background without destroying the activity, dispatching `pause` and `stop`.

In both cases `pause` and `stop` fire, so persist unsaved state in `pause`; see [Handling activities and their lifecycle](activities.md#saving-data-when-leaving-an-activity).

## See also

- [`Activity`](../api/activity.md): `handlesBack` and back events
- [`BackEvent`](../api/back-event.md): gesture progress, native `px` coordinates, and `swipeEdge`
- [Units](../api/units.md): native `px` and `activity.density`
- [Handling activities and their lifecycle](activities.md)
- [Building overlays and menus with views](overlays.md)
