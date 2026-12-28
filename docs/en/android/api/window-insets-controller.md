---
type: reference
native: android.view.WindowInsetsController
---

# `WindowInsetsController`

**`WindowInsetsController`** controls an activity's system bars (status bar, navigation bar, and caption bar): hiding or showing bars, configuring swipe-to-reveal behavior, and setting light or dark bar icon appearance.

Obtain it from [`Activity`](activity.md) via `activity.windowInsetsController` (may be `null`).

**Inheritance**: `WindowInsetsController` does not inherit from any class.

See [Avoiding system bars and cutouts](../guides/window-insets.md).

## Constructor

Cannot be constructed with `new`. `new WindowInsetsController()` throws `TypeError`; use `activity.windowInsetsController`.

## Static properties

| Constant | Description |
| --- | --- |
| `APPEARANCE_LIGHT_STATUS_BARS` <small>read-only</small> | Native integer flag for `'lightStatusBars'` |
| `APPEARANCE_LIGHT_NAVIGATION_BARS` <small>read-only</small> | Native integer flag for `'lightNavigationBars'` |
| `APPEARANCE_TRANSPARENT_CAPTION_BAR_BACKGROUND` <small>read-only</small> | Native integer flag for `'transparentCaptionBarBackground'` |
| `APPEARANCE_LIGHT_CAPTION_BARS` <small>read-only</small> | Native integer flag for `'lightCaptionBars'` |
| `BEHAVIOR_DEFAULT` <small>read-only</small> | Native integer constant for `'default'` |
| `BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE` <small>read-only</small> | Native integer constant for `'showTransientBarsBySwipe'` |

## Instance properties

| Property | Description |
| --- | --- |
| `systemBarsAppearance` <small>read-only</small> | Array of currently active appearance options: `'lightStatusBars'`, `'lightNavigationBars'`, `'transparentCaptionBarBackground'`, `'lightCaptionBars'` |
| `systemBarsBehavior` | Behavior when swiping from an edge while bars are hidden: `'default'` or `'showTransientBarsBySwipe'` |

## Instance methods

| Method | Description |
| --- | --- |
| `hide(types)` | Hides system bars specified by a [`WindowInsetsType`](window-insets-type.md) bitmask (for example, `WindowInsetsType.systemBars()`) |
| `show(types)` | Shows system bars specified by a [`WindowInsetsType`](window-insets-type.md) bitmask |
| `setSystemBarsAppearance(appearance, mask)` | Updates bar appearance flags: `appearance` lists flags to enable and `mask` lists flags to modify |

## Example

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new FrameLayout(activity);
  page.background = new ColorDrawable(Color.WHITE);
  activity.setContentView(page);

  const ic = activity.windowInsetsController;
  if (!ic) return;
  ic.setSystemBarsAppearance(
    ['lightStatusBars', 'lightNavigationBars'],
    ['lightStatusBars', 'lightNavigationBars'],
  );
  ic.systemBarsBehavior = 'showTransientBarsBySwipe';
  ic.hide(WindowInsetsType.systemBars());
});
```

## Corresponding Android API

`android.view.WindowInsetsController`.

## See also

- [`Activity`](activity.md)
- [`WindowInsets`](window-insets.md)
- [`WindowInsetsType`](window-insets-type.md)
- [Avoiding system bars and cutouts](../guides/window-insets.md)
