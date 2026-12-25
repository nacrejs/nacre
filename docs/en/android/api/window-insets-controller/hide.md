---
type: reference
native: "android.view.WindowInsetsController#hide"
---

# `WindowInsetsController`: `hide()` method

The **`hide()`** method hides some kinds of system bars, or puts away the soft keyboard.

## Syntax

```
hide(types)
```

### Parameters

**`types`**

An array of the things to hide; each item is one of these names, converted with `String()`:

| Name | What it is |
| --- | --- |
| `'statusBars'` | The status bar: the strip at the top of the screen showing the time and battery |
| `'navigationBars'` | The navigation bar: the back and home buttons, or the gesture bar, at the bottom of the screen |
| `'captionBar'` | The caption bar: the strip at the top of the window when the window is shown as a desktop window that can be moved and resized |
| `'systemBars'` | All three above |
| `'ime'` | The soft keyboard |

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- No argument: `Failed to execute 'hide' on 'WindowInsetsController': 1 argument required, but only 0 present.`
- `types` isn't an array (a string isn't accepted either): `Failed to execute 'hide' on 'WindowInsetsController': types: expected an array of names, got "statusBars"`
- A name isn't in the table above, including ones that can't be hidden such as `'systemGestures'`: `Failed to execute 'hide' on 'WindowInsetsController': types has no value "status"; expected one of: statusBars / navigationBars / captionBar / systemBars / ime`

**`DOMException`**

Called after the activity is destroyed, it throws `InvalidStateError`: `Failed to execute 'hide' on 'WindowInsetsController': the activity has been destroyed`. The arguments are checked first: when an argument is wrong, it throws the `TypeError` above.

## Description

- It doesn't hide on the spot. The system hides the bars after the call returns; the activity's window insets change with them, and the activity dispatches [`windowinsetschange`](../activity/windowinsetschange-event.md). Read [`activity.windowInsets`](../activity/windowinsets.md) again then: for a hidden bar, [`isVisible()`](../window-insets/isvisible.md) is `false` and its insets are 0.
- Once the bars are hidden, the user swiping in from the edge where a bar was brings it out. Whether it then stays or hides again by itself after a while depends on [`systemBarsBehavior`](systembarsbehavior.md).
- Hiding `'ime'` puts away the soft keyboard.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log('Status bar showing', insets.isVisible('statusBars'));
  });
  activity.windowInsetsController.hide(['statusBars']);
});
```

**Effect**: The status bar is hidden and the navigation bar stays; the last line the console prints is `Status bar showing false`.

## Corresponding Android API

`WindowInsetsController.hide(int types)`. In Java the argument is a bitmask of `WindowInsets.Type`, such as `WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars()`; here it is an array of names, `['statusBars', 'navigationBars']`.

## See also

- [`show()`](show.md): show them
- [`systemBarsBehavior`](systembarsbehavior.md): how the bars come back once hidden
- [`isVisible()`](../window-insets/isvisible.md): see which bars are showing
