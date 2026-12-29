---
type: reference
native: android.view.WindowInsets
status: partial
---

# `WindowInsets`

**`WindowInsets`** describes the window edges occupied by system bars, display cutouts, the soft keyboard, and system gesture regions. All inset dimensions are in **native physical pixels (`px`)** and returned as [`Insets`](insets.md).

App content draws edge-to-edge under system bars by default. Listen for [`insetschange`](window-insets-event.md) on a [`View`](view.md) or read `view.rootWindowInsets`, and query specific inset types using [`WindowInsetsType`](window-insets-type.md) bitmasks. Call `view.requestApplyInsets()` to trigger an insets pass manually.

**Inheritance**: `WindowInsets` does not inherit from any class.

See [Avoiding system bars and cutouts](../guides/window-insets.md) and [Moving UI with the keyboard](../guides/keyboard.md).

## Constructor

Cannot be constructed with `new`. `new WindowInsets()` throws `TypeError`.

Instances come from:

- `event.insets` on a [`View`](view.md)'s [`insetschange`](window-insets-event.md) event.
- `view.rootWindowInsets` on a [`View`](view.md) (`null` before attachment to a window).
- `event.windowInsets` on [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md).

## Instance properties

| Property | Description |
| --- | --- |
| `isConsumed` <small>read-only</small> | Whether these insets have been consumed |
| `isRound` <small>read-only</small> | Whether the device screen is round |

## Instance methods

| Method | Description |
| --- | --- |
| `getInsets(typeMask)` | Returns [`Insets`](insets.md) (in native `px`) currently occupied by visible windows matching `typeMask` from [`WindowInsetsType`](window-insets-type.md) |
| `getInsetsIgnoringVisibility(typeMask)` | Returns [`Insets`](insets.md) ignoring current visibility (for example, size of temporarily hidden system bars; not applicable to `ime()`) |
| `hasInsets()` | Returns whether any non-zero insets exist |
| `isVisible(typeMask)` | Returns whether windows matching `typeMask` are currently visible |

## Example

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  const label = new TextView(activity);
  label.text = 'Safe content';
  root.addView(label);

  root.addEventListener('insetschange', (ev) => {
    const safe = ev.insets.getInsets(
      WindowInsetsType.systemBars() | WindowInsetsType.displayCutout(),
    );
    root.setPadding(safe.left, safe.top, safe.right, safe.bottom);
    console.log('status bar visible:', ev.insets.isVisible(WindowInsetsType.statusBars()));
  });

  activity.setContentView(root);
  root.requestApplyInsets();
});
```

## Corresponding Android API

`android.view.WindowInsets`.

## See also

- [`WindowInsetsType`](window-insets-type.md)
- [`WindowInsetsEvent`](window-insets-event.md)
- [`Insets`](insets.md)
- [`WindowInsetsController`](window-insets-controller.md)
- [`WindowInsetsAnimation`](window-insets-animation.md)
- [Units](units.md): native `px`
