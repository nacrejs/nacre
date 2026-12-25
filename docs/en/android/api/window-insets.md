---
type: reference
native: android.view.WindowInsets
status: partial
---

# `WindowInsets`

**`WindowInsets`** represents how much of the four sides of the activity's window is taken up by system elements: the status bar, the navigation bar, the camera cutout, the soft keyboard, and the areas the system uses to recognize gestures. These taken-up sides are called **window insets**.

By default the activity's content fills the whole window, including under the status bar and the navigation bar. The system doesn't shrink the content inward for the app: to keep the content from being covered, read the window insets and add padding to the views by them.

`WindowInsets` is a snapshot. When you read [`activity.windowInsets`](activity/windowinsets.md), the runtime asks the system once for the insets at that time and hands them to JS; if the system's insets change afterward, the one in your hand doesn't change. When the insets change, the activity dispatches [`windowinsetschange`](activity/windowinsetschange-event.md), and reading again gives the new values. In the animation of the keyboard popping up and hiding, the insets of each frame come with the [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md) event.

Each property is an [`Insets`](insets.md): how much each of the left, top, right and bottom sides is taken up, in [dp](units.md), possibly fractional. The insets and the padding use the same unit, so you can write them straight into properties such as `paddingTop`.

**Inheritance**: `WindowInsets` doesn't inherit from any other class.

To keep content clear of the status bar, the navigation bar and the camera cutout, see the guide [Stay clear of system bars and the display cutout](../guides/window-insets.md); to make the UI move with the keyboard, see [Move the UI with the keyboard](../guides/keyboard.md).

## Constructor

It can't be created with `new`. `new WindowInsets()` throws `TypeError: Illegal constructor: WindowInsets is given by the system`.

You get it from two places:

- The activity's [`windowInsets`](activity/windowinsets.md) property: the current insets.
- The [`windowInsets`](window-insets-animation-progress-event/windowinsets.md) of the [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md) event: the insets of this frame in an animation.

## Instance properties

All the properties below are read-only. Assigning to them throws `TypeError`. The value of each property is an [`Insets`](insets.md).

| Property | Description |
| --- | --- |
| [`systemBars`](window-insets/systembars.md) <small>read-only</small> | The sides the status bar, the navigation bar and the caption bar take up together |
| [`statusBars`](window-insets/statusbars.md) <small>read-only</small> | The sides the status bar takes up |
| [`navigationBars`](window-insets/navigationbars.md) <small>read-only</small> | The sides the navigation bar takes up |
| [`displayCutout`](window-insets/displaycutout.md) <small>read-only</small> | The sides the camera cutout or notch takes up |
| [`ime`](window-insets/ime.md) <small>read-only</small> | The sides the soft keyboard takes up. When the keyboard is hidden, all four sides are 0 |
| [`systemGestures`](window-insets/systemgestures.md) <small>read-only</small> | The areas the system uses to recognize gestures such as back and going to the home screen |
| [`tappableElement`](window-insets/tappableelement.md) <small>read-only</small> | The tappable areas of the system bars |

## Instance methods

| Method | Description |
| --- | --- |
| [`isVisible()`](window-insets/isvisible.md) | Whether a kind of system window (status bar, navigation bar, keyboard…) was showing on screen when these insets were taken |

## Which one to use

| What you want to do | Which one to use |
| --- | --- |
| Keep content from being covered by the status bar and the navigation bar | `systemBars` |
| Keep content from being covered by the camera cutout in landscape too | `systemBars` and `displayCutout`, taking the larger on each side |
| Move an input bar up with the keyboard | `ime` |
| Keep drags along the screen edge from conflicting with the system's back gesture | `systemGestures` |

`systemBars` doesn't include the camera cutout. On a Pixel 6 (Android 17) in portrait the cutout is at the top, covered by the status bar, and the top edges of the two are equally tall; after turning to landscape the cutout moves to the side, and the left and right sides of `systemBars` don't include it.

## Examples

### Keep the activity's content clear of system bars and the cutout

Start from a blank app. The activity's root view is inset by `systemBars` and `displayCutout`, and when the insets change after rotating or split screen, it is set again.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const title = new TextView();
  title.text = 'A title the status bar doesn\'t cover';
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
    // In right-to-left languages, start is the right side
    const rtl = activity.configuration.layoutDirection === 'rtl';
    root.paddingStart = rtl ? right : left;
    root.paddingEnd = rtl ? left : right;
    root.paddingTop = Math.max(bars.top, cutout.top);
    root.paddingBottom = Math.max(bars.bottom, cutout.bottom);
  });
});
```

**Effect**

- The title appears below the status bar. In portrait on a Pixel 6, the root view's top padding is about 48.76 dp and its bottom padding is 24 dp (the gesture navigation bar).
- When turned to landscape or in split screen, the system dispatches the insets again, and the listener sets the padding by the new values.

After adding padding by `systemBars`, the text at the top can be tapped.

### Look at the values of each one

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const b = insets.systemBars;
    console.log('systemBars', b.left, b.top, b.right, b.bottom);
    console.log('ime', insets.ime.bottom);
  });
});
```

**Result**: Started in portrait on a Pixel 6 (Android 17, display size at the factory setting), the four numbers on the first line are 0, about 48.76 (128 pixels), 0 and 24; with the keyboard hidden, the second line prints `ime 0`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `view.getRootWindowInsets()` | `activity.windowInsets` |
| `view.setOnApplyWindowInsetsListener(…)` | `activity.addEventListener('windowinsetschange', …)` |
| `insets.getInsets(WindowInsets.Type.systemBars())` | `insets.systemBars` |
| `insets.getInsets(WindowInsets.Type.statusBars())` | `insets.statusBars` |
| `insets.getInsets(WindowInsets.Type.navigationBars())` | `insets.navigationBars` |
| `insets.getInsets(WindowInsets.Type.displayCutout())` | `insets.displayCutout` |
| `insets.getInsets(WindowInsets.Type.ime())` | `insets.ime` |
| `insets.getInsets(WindowInsets.Type.systemGestures())` | `insets.systemGestures` |
| `insets.getInsets(WindowInsets.Type.tappableElement())` | `insets.tappableElement` |
| `insets.isVisible(WindowInsets.Type.statusBars())` | `insets.isVisible('statusBars')` |

Java's insets are integer pixels; in JS they are dp, already converted with the activity's density. The listener isn't installed on a view but on the activity, and is dispatched only to the activity; how the insets are distributed to child views is up to JS, and there is no return value of `onApplyWindowInsets` and no passing down.

## See also

- [Stay clear of system bars and the display cutout](../guides/window-insets.md): add padding to the activity by the insets, and handle rotation and split screen
- [`Insets`](insets.md): the type of each one
- [`Activity`](activity.md): the `windowInsets` property and the `windowinsetschange` event
- [`WindowInsetsAnimation`](window-insets-animation.md): the insets of each frame when the keyboard pops up and hides
- [Units](units.md): dp
