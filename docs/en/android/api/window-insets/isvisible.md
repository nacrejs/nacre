---
type: reference
native: "android.view.WindowInsets#isVisible"
---

# `WindowInsets`: `isVisible()` method

The **`isVisible()`** method says whether a kind of system window (status bar, navigation bar, soft keyboard…) was showing on screen at the moment these insets were taken.

## Syntax

```
isVisible(type)
```

### Parameters

**`type`**

A string, converted with `String()`, that is one of the names below. The names are the same as the properties of `WindowInsets`:

| Name | What it is |
| --- | --- |
| `'statusBars'` | The status bar: the strip at the top of the screen showing the time and battery |
| `'navigationBars'` | The navigation bar: the back and home buttons or the gesture bar at the bottom of the screen |
| `'systemBars'` | The status bar, the navigation bar and the caption bar (the strip at the top of the window when it is shown as a desktop window that can be moved and resized). `true` only when all three are showing |
| `'ime'` | The soft keyboard |
| `'displayCutout'` | The cutout or notch in the screen |
| `'systemGestures'` | The areas the system takes for the back and home gestures |
| `'tappableElement'` | The areas of the system bars that can be tapped |

### Return value

A boolean: `true` when it is showing, `false` when it isn't, whether or not it overlaps this activity.

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'isVisible' on 'WindowInsets': 1 argument required, but only 0 present.`
- A name not in the table above: `Failed to execute 'isVisible' on 'WindowInsets': type has no value "status"; expected one of: systemBars / statusBars / navigationBars / displayCutout / ime / systemGestures / tappableElement`

## Description

- `WindowInsets` is a snapshot: calling this several times on the same object gives the same result. After bars are hidden or shown, or the keyboard shows or hides, the activity dispatches [`windowinsetschange`](../activity/windowinsetschange-event.md); read [`activity.windowInsets`](../activity/windowinsets.md) again then for the new result.
- After hiding the status bar with [`hide()`](../window-insets-controller/hide.md), `isVisible('statusBars')` is `false`; after [`show()`](../window-insets-controller/show.md) it is `true` again.
- On a phone `isVisible('systemBars')` reads `false`, even while the status bar and navigation bar are both showing (measured on a Pixel 6): `'systemBars'` includes the caption bar, which only windows shown as desktop windows have. To know whether the status bar and navigation bar are showing, ask `'statusBars'` and `'navigationBars'` separately.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log(insets.isVisible('statusBars'), insets.isVisible('ime'));
  });
  activity.windowInsetsController.hide(['statusBars']);
});
```

**Result**: Once the status bar is hidden, the console prints `false false`. With an input field in the activity, tapping the field to show the keyboard prints `false true`.

## Corresponding Android API

`WindowInsets.isVisible(int typeMask)`. Java takes a bitmask of `WindowInsets.Type` and returns `true` only when every type in the mask is showing; here you ask about one type at a time, named after the `WindowInsets.Type` method: `WindowInsets.Type.statusBars()` is written `'statusBars'`.

## See also

- [`WindowInsets`](../window-insets.md)
- [`WindowInsetsController`](../window-insets-controller.md): hiding and showing the system bars
