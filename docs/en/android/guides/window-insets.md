# Avoiding the system bars and the display cutout

This guide covers how to keep an activity's content from being covered by the status bar, the navigation bar and the camera cutout, while letting the background fill the whole screen. It uses the activity's [`windowInsets`](../api/activity/windowinsets.md) property and the [`windowinsetschange`](../api/activity/windowinsetschange-event.md) event; the value types are [`WindowInsets`](../api/window-insets.md) and [`Insets`](../api/insets.md).

An activity's content fills the whole window, including under the status bar (the strip at the top of the screen that shows the time and battery) and the navigation bar (the gesture bar or three buttons at the bottom of the screen). The system doesn't shrink the content inward for the app. The edges taken by these system things are called **window insets**: read how much each of the four edges is taken, and add padding to the views yourself. Insets are in [dp](../api/units.md), the same unit as padding, so they can be written directly into properties such as `paddingTop`.

## Recommended approach

- **Subscribe to the activity's `windowinsetschange` in `activitycreate`, and in the listener read `activity.windowInsets` and set the padding.** At the moment of `activitycreate` the window isn't attached to the screen yet and `windowInsets` is `null`; once it is attached, the system supplies the insets once and the activity dispatches the first `windowinsetschange`.
- **Don't hard-code the heights of the status bar and the navigation bar.** They differ by phone, by portrait or landscape, and by split screen: in split screen the window in the upper half has a bottom of 0, and the window in the lower half has a top of 0. Set them from the values you read.
- **Let the background reach the edges, and shrink only the content inward.** Add the insets to the padding of the view that has the background: the background fills the whole view, and the padding only moves the text and child views inward.
- **In landscape, look at `displayCutout` too.** `systemBars` doesn't include the camera cutout; when the screen is turned, the cutout moves to the side, and each edge takes the larger of the two.
- **Have the listener set all the padding from the current values, instead of adding to or subtracting from the previous values.** The same values can arrive twice in a row.

## A first example

Starting from an empty app: one activity, with a title bar at the top and a button bar at the bottom. The background colors of both bars reach the screen edges, and the text isn't covered by the status bar or the navigation bar.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.background = new ColorDrawable('#ffffff');

  const header = new TextView();
  header.text = 'Orders';
  header.textSize = 20;
  header.background = new ColorDrawable('#e3f2fd');
  header.paddingStart = 16;
  header.layout = { width: 'matchParent' };

  const body = new TextView();
  body.text = 'This is the content of the activity';
  body.paddingStart = 16;
  body.paddingTop = 16;
  body.layout = { width: 'matchParent', height: 0, weight: 1 };

  const footer = new TextView();
  footer.text = 'Check out';
  footer.textSize = 18;
  footer.gravity = ['centerHorizontal'];
  footer.background = new ColorDrawable('#eeeeee');
  footer.layout = { width: 'matchParent' };

  root.addView(header);
  root.addView(body);
  root.addView(footer);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    // The title bar's background reaches under the status bar, and the text is below the status bar
    header.paddingTop = bars.top + 12;
    header.paddingBottom = 12;
    // The button bar's background reaches under the navigation bar, and the text is above the navigation bar
    footer.paddingTop = 12;
    footer.paddingBottom = bars.bottom + 12;
    // left and right of Insets are the left and right of the screen; in right-to-left languages, start is the right
    const rtl = activity.configuration.layoutDirection === 'rtl';
    root.paddingStart = rtl ? bars.right : bars.left;
    root.paddingEnd = rtl ? bars.left : bars.right;
  });
});
```

**Effect**

- The title bar's light blue background starts at the very top of the screen, with the status bar displayed over it; the word "Orders" is 12 dp below the status bar.
- The button bar's gray background reaches all the way to the bottom of the screen; "Check out" is 12 dp above the navigation bar.
- The content in the middle fills the space between the two bars.

On a Pixel 6 (Android 17, gesture navigation) in portrait, `systemBars` is left 0, top about 48.76, right 0, bottom 24 dp, so the title bar's top padding is about 60.76 dp and the button bar's bottom padding is 36 dp.

## When insets arrive and when they change

| When | Reading `activity.windowInsets` | `windowinsetschange` |
| --- | --- | --- |
| In the `activitycreate` callback | `null` | Not dispatched yet |
| After the window is attached to the screen | A `WindowInsets` | Dispatched the first time |
| Rotating, entering or leaving split screen, dragging the split-screen divider | The new value | Dispatched |
| The keyboard shows or hides | `ime` has changed | Dispatched |
| After the activity is destroyed | `null` | No longer dispatched |

The activity isn't recreated on rotation, and every change dispatches `windowinsetschange`.

- `windowinsetschange` is a plain [`Event`](../api/event.md); it doesn't carry the insets values and can't be canceled. Read `activity.windowInsets` once in the listener.
- It is dispatched on the spot: the listener is called as the system distributes the insets, and isn't scheduled for the next turn.
- Each read of `activity.windowInsets` is a new snapshot, and the one you hold doesn't change along with it. To get the new value, read again.
- Occasionally it arrives twice in a row with the same values. So the listener sets the padding from the current values; don't accumulate.

## Avoiding the camera cutout in landscape

`systemBars` includes only the status bar and the navigation bar (and, in windowed mode, the caption bar at the top of the window); it doesn't include the camera cutout. On a Pixel 6 in portrait, the cutout is at the top, covered by the status bar, and the tops of the two are equally high; when the screen is turned the cutout moves to the side, and the left and right edges of `systemBars` don't include it. For each edge take the larger of `systemBars` and `displayCutout`:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const title = new TextView();
  title.text = 'Not covered by the cutout when turned either';
  title.textSize = 24;
  root.addView(title);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    const cutout = insets.displayCutout;
    const left = Math.max(bars.left, cutout.left);
    const right = Math.max(bars.right, cutout.right);
    const rtl = activity.configuration.layoutDirection === 'rtl';
    root.paddingStart = rtl ? right : left;
    root.paddingEnd = rtl ? left : right;
    root.paddingTop = Math.max(bars.top, cutout.top);
    root.paddingBottom = Math.max(bars.bottom, cutout.bottom);
  });
});
```

**Effect**

- In portrait, the title is below the status bar.
- After the screen is turned to landscape, the title isn't covered by the camera cutout at the side.

On a Pixel 6 (Android 17, gesture navigation) turned to landscape, `systemBars` is left 0, top about 28.2, right 0, bottom 24 dp: the status bar is shorter in landscape, and the gesture bar is still on the bottom edge.

## In split screen

When two apps are split top and bottom, the status bar covers only the upper window and the navigation bar covers only the lower window. `systemBars` measured by hand on a Pixel 6 (Android 17, gesture navigation):

| Where the window is | Window size | `systemBars` (left, top, right, bottom, dp) |
| --- | --- | --- |
| Full screen | 411 × 914 dp | 0, 48.8, 0, 24 |
| Split screen, upper half | 411 × 452 dp | 0, 48.8, 0, 0 |
| Split screen, lower half | 411 × 452 dp | 0, 0, 0, 24 |
| Lower half, after the divider is dragged down | 411 × 313 dp | 0, 0, 0, 24 |

Every change dispatched `windowinsetschange`. The two examples above need no change: shrinking inward according to `systemBars` shrinks only the top in the upper half and only the bottom in the lower half. Read the window size from the activity's [`configuration`](../api/activity/configuration.md), see [Handling activities and their lifecycle](activities.md#handling-configuration-changes).

## Keeping things dragged at the edge away from the system gestures

With gesture navigation, swiping inward from the left or right edge of the screen goes back, and swiping up from the bottom edge goes to the home screen. The areas the system uses to recognize these gestures are [`systemGestures`](../api/window-insets/systemgestures.md). For controls such as a slider dragged sideways, leave this much width on each side, and the user won't start the drag in the area of the system gestures:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const track = new View();
  track.background = new ColorDrawable('#bbdefb');
  track.layout = { width: 'matchParent', height: 48 };
  root.addView(track);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const gestures = insets.systemGestures;
    const bars = insets.systemBars;
    root.paddingTop = bars.top;
    const edge = Math.max(gestures.left, gestures.right);
    track.layout.margin = { start: edge, end: edge };
  });
});
```

**Effect**: The light blue bar is below the status bar, with each end the width of a system gesture area away from the edge of the screen. On a Pixel 6 (Android 17, gesture navigation), in the window of the lower half in split screen, `systemGestures` was measured as left 29.7, top 0, right 29.7, bottom 32 dp.

## Full screen: hiding the system bars

For an activity that fills the whole screen, such as a video or photo viewer, hide the status bar and navigation bar with the activity's [`windowInsetsController`](../api/activity/windowinsetscontroller.md):

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();
  root.background = new ColorDrawable('#000000');
  activity.contentView = root;

  const bars = activity.windowInsetsController;
  // A swipe from the screen edge shows the bars over the content for a moment, then they hide again
  bars.systemBarsBehavior = 'showTransientBarsBySwipe';
  bars.hide(['systemBars']);

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log(insets.isVisible('statusBars') ? 'status bar shown' : 'status bar hidden');
  });
});
```

**Result**

- The activity is all black, with no status bar or navigation bar.
- Once the bars are hidden, the activity dispatches `windowinsetschange` and `status bar hidden` is printed. `systemBars` is then 0 on all four edges, so code that sets padding from `systemBars`, as above, needs no change: the content reaches the edges of the screen.
- Swiping down from the top edge shows the bars over the content, and after a moment they hide again.

To leave full screen, call [`show(['systemBars'])`](../api/window-insets-controller/show.md). To hide only one kind of bar, write `'statusBars'` or `'navigationBars'`. To tell whether the bars are showing, ask [`isVisible()`](../api/window-insets/isvisible.md) about `'statusBars'` and `'navigationBars'` separately. Left unchanged, [`systemBarsBehavior`](../api/window-insets-controller/systembarsbehavior.md) is `'default'`: a swipe brings the bars back, and they stay.

## Dark bar icons on a light background

The status bar and navigation bar are drawn over the activity's content, so the time and battery icons and the navigation bar need to stand out from the background below them. On a light background, switch the icons to dark with [`systemBarsAppearance`](../api/window-insets-controller/systembarsappearance.md); to follow dark mode, set it again in [`configurationchange`](../api/activity/configurationchange-event.md):

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();
  activity.contentView = root;

  const apply = () => {
    const night = activity.configuration.isNightModeActive;
    root.background = new ColorDrawable(night ? '#121212' : '#fafafa');
    activity.windowInsetsController.systemBarsAppearance =
      night ? [] : ['lightStatusBars', 'lightNavigationBars'];
  };
  apply();
  activity.addEventListener('configurationchange', apply);
});
```

**Result**

- In light mode the background is light gray, and the status bar icons and navigation bar are dark.
- In dark mode the background turns dark and the icons turn light again.

## When the keyboard shows

The edges taken by the soft keyboard are [`ime`](../api/window-insets/ime.md) (IME is the input method; the soft keyboard on the screen is it), and when the keyboard is hidden all four edges are 0. The activity also dispatches `windowinsetschange` when the keyboard shows and hides. Whether the system pushes the whole window up is decided by the activity's [`softInputAdjust`](../api/activity/softinputadjust.md). For how to make an input bar follow the keyboard, see [Moving the interface with the keyboard](keyboard.md).

## See also

- [`WindowInsets`](../api/window-insets.md): each of the insets, and which one to use for what
- [`Insets`](../api/insets.md): how much each of the four edges takes
- [`windowInsets`](../api/activity/windowinsets.md), [`windowinsetschange`](../api/activity/windowinsetschange-event.md)
- [`paddingTop`](../api/view/paddingtop.md), [`paddingStart`](../api/view/paddingstart.md): padding
- [Units](../api/units.md): dp
- [Moving the interface with the keyboard](keyboard.md)
- [Laying out with layout containers](layouts.md)
- [`WindowInsetsController`](../api/window-insets-controller.md): hiding and showing the system bars, and setting whether their icons are dark
