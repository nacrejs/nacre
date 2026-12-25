---
type: reference
native: android.view.WindowInsetsController
---

# `WindowInsetsController`

**`WindowInsetsController`** represents the controller of an activity's system bars: use it to hide or show the status bar and navigation bar, to set how the user brings them back once they are hidden, and to set whether the icons on the bars are dark or light.

The status bar is the strip at the top of the screen showing the time, battery, and notification icons; the navigation bar is the back and home buttons at the bottom of the screen, or the bar shown there with gesture navigation. Together they are called the system bars.

Each activity has one, which you get from the activity's [`windowInsetsController`](activity/windowinsetscontroller.md). After bars are hidden or shown, the activity's [window insets](window-insets.md) change with them: the activity dispatches [`windowinsetschange`](activity/windowinsetschange-event.md); read [`activity.windowInsets`](activity/windowinsets.md) again and use [`isVisible()`](window-insets/isvisible.md) to see which bars are showing.

**Inheritance**: `WindowInsetsController` doesn't inherit from any other class.

For how to keep content clear of the system bars, see the guide [Avoiding the system bars and the display cutout](../guides/window-insets.md).

## Constructor

Can't be created with `new`. `new WindowInsetsController()` throws `TypeError: Illegal constructor: WindowInsetsController is created by the system, not by new`. Use the activity's [`windowInsetsController`](activity/windowinsetscontroller.md); for the same activity every read gives the same object.

## Instance properties

| Property | Description |
| --- | --- |
| [`systemBarsBehavior`](window-insets-controller/systembarsbehavior.md) | Once the bars are hidden, how they come back when the user swipes in from the edge of the screen |
| [`systemBarsAppearance`](window-insets-controller/systembarsappearance.md) | How the bars look: dark or light icons |

## Instance methods

| Method | Description |
| --- | --- |
| [`hide()`](window-insets-controller/hide.md) | Hides these bars |
| [`show()`](window-insets-controller/show.md) | Shows these bars |
| [`controlWindowInsetsAnimation()`](window-insets-controller/controlwindowinsetsanimation.md) | Requests frame-by-frame control over an insets animation |

## After the activity is destroyed

After the activity is destroyed, its `WindowInsetsController` is still there: `systemBarsBehavior` and `systemBarsAppearance` can still be read and written, reading back the value at the moment of destruction or the value written afterwards, with no effect; `hide()` and `show()` throw `InvalidStateError`, and `controlWindowInsetsAnimation()` rejects with `InvalidStateError`.

## Examples

### Viewing a photo full screen: hiding the system bars

Starting from a blank app. The activity is filled with black and the status bar and navigation bar are hidden; when the user swipes in from an edge, the bars come out for a moment and then hide again by themselves.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const photo = new FrameLayout();
  photo.background = new ColorDrawable('#000000');
  activity.contentView = photo;

  const controller = activity.windowInsetsController;
  controller.systemBarsBehavior = 'showTransientBarsBySwipe';
  controller.hide(['systemBars']);
});
```

**Effect**

- Black fills the whole screen, and the status bar and navigation bar aren't shown.
- Swiping down from the top of the screen brings the status bar out over the black for a moment; after a while it hides again by itself.

### Dark status bar icons on a white background

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new FrameLayout();
  page.background = new ColorDrawable('#ffffff');
  activity.contentView = page;
  activity.windowInsetsController.systemBarsAppearance = ['lightStatusBars', 'lightNavigationBars'];
});
```

**Effect**: On the white background, the time and battery icons in the status bar and the navigation bar are dark and easy to see.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `getWindow().getInsetsController()` | `activity.windowInsetsController` |
| `controller.hide(WindowInsets.Type.systemBars())` | `controller.hide(['systemBars'])` |
| `controller.show(WindowInsets.Type.statusBars())` | `controller.show(['statusBars'])` |
| `controller.setSystemBarsBehavior(BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE)` | `controller.systemBarsBehavior = 'showTransientBarsBySwipe'` |
| `controller.setSystemBarsAppearance(APPEARANCE_LIGHT_STATUS_BARS, APPEARANCE_LIGHT_STATUS_BARS)` | `controller.systemBarsAppearance = ['lightStatusBars']` |
| `insets.isVisible(WindowInsets.Type.statusBars())` | `activity.windowInsets.isVisible('statusBars')` |

In Java the bar types and the appearance are integer bitmasks; here they are arrays of names.

## See also

- [Avoiding the system bars and the display cutout](../guides/window-insets.md)
- [`Activity`](activity.md): `windowInsetsController` hangs off it
- [`WindowInsets`](window-insets.md): how much of the window the bars take up; `isVisible()` tells whether they are showing
- [`WindowInsetsAnimationController`](window-insets-animation-controller.md): interactive control of insets animations
