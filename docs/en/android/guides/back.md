# Handling the back button and the back gesture

This guide covers how to let JS take over the back button and the back gesture: going back one level in the app's own stack of pages made from views, and animating along with the back gesture as it follows the finger. It uses the [`handlesBack`](../api/activity/handlesback.md) property of [`Activity`](../api/activity.md) and the four events [`back`](../api/activity/back-event.md), [`backstart`](../api/activity/backstart-event.md), [`backprogress`](../api/activity/backprogress-event.md) and [`backcancel`](../api/activity/backcancel-event.md); the event object for the gesture is [`BackEvent`](../api/back-event.md).

The user has two ways to go back: pressing the back button (the button in three-button navigation), or using the back gesture (swiping inward from the left or right edge of the screen). "Back" below includes both.

## Recommended approach

- **Set `handlesBack` to `true` when there is something to go back to, and back to `false` when there isn't.** The system needs to know who handles a back before the user starts it, and can't wait for JS to answer on the spot. So every time the page stack changes (one level pushed, one level popped, an overlay opened or closed), set `handlesBack` right immediately.
- **Go back one level in `back`.** `back` means the user completed a back: released the gesture, or pressed the back button.
- **When animating along with the gesture, move in `backprogress`, and finish in `back` and `backcancel`.** Pressing the back button doesn't dispatch `backprogress`, so the finishing in `back` must be able to start from any position.
- **After going back to the home page, set `handlesBack` back to `false`.** From then on back is handled by the system, and the user can leave the app with back.

## A first example

Starting from an empty app: tapping the home page pushes a detail page, and back returns to the home page.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();

  const home = new TextView();
  home.text = 'Home: tap to open the details';
  home.textSize = 20;
  home.paddingTop = 80;
  home.paddingStart = 24;
  home.layout = { width: 'matchParent', height: 'matchParent' };
  root.addView(home);

  /** @type {View[]} */
  const stack = [];

  /** @param {View} page */
  function push(page) {
    page.layout = { width: 'matchParent', height: 'matchParent' };
    page.background = new ColorDrawable('#ffffff');
    root.addView(page);
    stack.push(page);
    activity.handlesBack = true;
  }

  function pop() {
    const page = stack.pop();
    if (page !== undefined) root.removeView(page);
    activity.handlesBack = stack.length > 0;
  }

  home.addEventListener('click', () => {
    const detail = new TextView();
    detail.text = 'Details: press back to return to the home page';
    detail.textSize = 20;
    detail.paddingTop = 80;
    detail.paddingStart = 24;
    push(detail);
  });

  activity.addEventListener('back', pop);
  activity.contentView = root;
});
```

**Effect**

- Tapping the home page puts the detail page on top of it.
- Pressing the back button or using the back gesture on the detail page removes it and returns to the home page. The app doesn't exit, and the activity stays in the foreground.
- Going back again on the home page, `handlesBack` is already `false` and the system handles it: the activity is closed, or the app moves to the background, see [When back isn't handled](#when-back-isnt-handled) below.

## Which events come with a back

While `handlesBack` is `true`, the activity dispatches these events in order; while it is `false`, it dispatches none of them. Measured on a Pixel 6 (Android 17):

| What the user did | Events |
| --- | --- |
| Pressed the back button | `backstart`, `back`. No `backprogress` in between |
| Swiped inward from the edge, released | `backstart`, some `backprogress`, `back` |
| Swiped inward from the edge, swiped back to the edge and released | Starts with `backstart` and ends with `backcancel`, no `back` |

The event object of `backstart` and `backprogress` is [`BackEvent`](../api/back-event.md):

| Field | Meaning |
| --- | --- |
| [`progress`](../api/back-event/progress.md) | How far the gesture has gone, 0 to 1 |
| [`touchX`](../api/back-event/touchx.md), [`touchY`](../api/back-event/touchy.md) | The position of the finger in the window, in dp. There is no finger when the back button is pressed, and it is `null` |
| [`swipeEdge`](../api/back-event/swipeedge.md) | The edge the gesture swiped in from: `'left'`, `'right'`; `'none'` when the back button is pressed |

`back` and `backcancel` are plain [`Event`](../api/event.md)s and carry no fields.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backstart', (e) => {
    console.log('back started', e.swipeEdge, e.touchX, e.touchY);
  });
  activity.addEventListener('back', () => console.log('back completed'));
  activity.addEventListener('backcancel', () => console.log('back abandoned'));
});
```

**Effect**

- Pressing the back button: prints `back started none null null`, then `back completed`.
- Swiping inward from the left edge and releasing: prints `back started left` plus the finger's position (in dp), then `back completed`. On a Pixel 6, with the finger starting the swipe at half the screen height, `touchY` is about 457.
- Swiping out and then back to the edge and releasing: prints `back started left …`, then `back abandoned`.

A few things to note:

- These events can't be canceled. Whether this back is handled is decided by the value of `handlesBack` before the user starts the back.
- The callback runs a little after the thing happened.
- Android 13 and earlier have no `backstart`, `backprogress` or `backcancel`, and dispatch only `back`. The code must also go back one level correctly when it receives only `back`.

## Animating along with the back gesture

While the user swipes inward from the edge, let the top layer move outward with the finger, slide away on release, and slide back on abandon:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();

  const home = new TextView();
  home.text = 'Home';
  home.paddingTop = 80;
  home.layout = { width: 'matchParent', height: 'matchParent' };
  const detail = new TextView();
  detail.text = 'Details: swipe right from the left edge';
  detail.paddingTop = 80;
  detail.background = new ColorDrawable('#ffffff');
  detail.layout = { width: 'matchParent', height: 'matchParent' };
  root.addView(home);
  root.addView(detail);
  activity.contentView = root;
  activity.handlesBack = true;

  activity.addEventListener('backprogress', (e) => {
    // The detail page moves right as far as the gesture has gone, at most 120 dp
    detail.translationX = e.progress * 120;
  });
  activity.addEventListener('backcancel', () => {
    detail.animate({ translationX: 0 }, { duration: 150 });
  });
  activity.addEventListener('back', async () => {
    const width = detail.frame?.width ?? 400;
    await detail.animate({ translationX: width }, { duration: 200 });
    root.removeView(detail);
    activity.handlesBack = false;
  });
});
```

**Effect**

- Swiping inward from the left edge, the detail page moves right with the finger, revealing the home page underneath.
- Releasing: the detail page slides out past the right edge of the screen from where it is, and is then removed.
- Swiping back to the edge and releasing: the detail page slides back to where it was.
- Pressing the back button: there is no `backprogress`, and the detail page slides out directly from where it is.

`progress` doesn't necessarily reach 1 on release: measured once on a Pixel 6, after swiping across and releasing, the back completed and the last `backprogress` had a `progress` of 0.435. So the animation in `back` starts from the current `translationX`; don't assume the previous frame has reached the end.

## Closing an overlay with back while it is open

Overlays such as dialogs and menus are also made from views. When you open an overlay, set `handlesBack` to `true`, close the overlay in `back`, and after closing it set `handlesBack` back according to the state of the page stack. For how to write it, see [Building dialogs and menus from views](overlays.md).

## When back isn't handled

When `handlesBack` is `false` (the default), the system handles back by its own rules, and the activity dispatches none of these four events:

- The activity is closed: it is destroyed, and [`activitydestroy`](../api/application/activitydestroy-event.md) is dispatched on `application`. On a Pixel 6 (Android 17), this is what pressing back does in an app launched from the command line.
- From Android 12, when back is pressed on the first activity of an app opened from the home screen, the system moves the app to the background and the activity isn't destroyed; only `pause` and `stop` are dispatched.

Both cases dispatch `pause` and `stop`, so save the data you need to keep when leaving in `pause`, not only in `activitydestroy`. See [Handling activities and their lifecycle](activities.md#saving-data-when-leaving-the-activity).

After the activity is destroyed, `handlesBack` can still be read and written, but no longer has any effect.

## See also

- [`handlesBack`](../api/activity/handlesback.md)
- [`back`](../api/activity/back-event.md), [`backstart`](../api/activity/backstart-event.md), [`backprogress`](../api/activity/backprogress-event.md), [`backcancel`](../api/activity/backcancel-event.md)
- [`BackEvent`](../api/back-event.md): the progress of the gesture, the position of the finger, the edge it swiped in from
- [`animate()`](../api/view/animate.md): the animations on release and on abandon
- [Handling activities and their lifecycle](activities.md): what happens after the activity is closed
- [Building dialogs and menus from views](overlays.md)
