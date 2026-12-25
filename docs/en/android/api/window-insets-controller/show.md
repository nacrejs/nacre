---
type: reference
native: "android.view.WindowInsetsController#show"
---

# `WindowInsetsController`: `show()` method

The **`show()`** method shows system bars that were hidden, or brings up the soft keyboard.

## Syntax

```
show(types)
```

### Parameters

**`types`**

An array of the things to show; each item is one of these names, converted with `String()`:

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

- No argument: `Failed to execute 'show' on 'WindowInsetsController': 1 argument required, but only 0 present.`
- `types` isn't an array (a string isn't accepted either): `Failed to execute 'show' on 'WindowInsetsController': types: expected an array of names, got "statusBars"`
- A name isn't in the table above: `Failed to execute 'show' on 'WindowInsetsController': types has no value "status"; expected one of: statusBars / navigationBars / captionBar / systemBars / ime`

**`DOMException`**

Called after the activity is destroyed, it throws `InvalidStateError`: `Failed to execute 'show' on 'WindowInsetsController': the activity has been destroyed`. The arguments are checked first: when an argument is wrong, it throws the `TypeError` above.

## Description

- It doesn't show them on the spot. The system shows the bars after the call returns; the activity's window insets change with them, and the activity dispatches [`windowinsetschange`](../activity/windowinsetschange-event.md). Read [`activity.windowInsets`](../activity/windowinsets.md) again then: for a bar that is shown, [`isVisible()`](../window-insets/isvisible.md) is `true`.
- When showing `'ime'`, the keyboard only comes up if an input has focus.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const controller = activity.windowInsetsController;
  controller.hide(['systemBars']);
  setTimeout(() => controller.show(['systemBars']), 3000);
});
```

**Effect**: When the activity opens, the status bar and navigation bar are hidden; 3 seconds later they are shown.

## Corresponding Android API

`WindowInsetsController.show(int types)`. In Java the argument is a bitmask of `WindowInsets.Type`; here it is an array of names.

## See also

- [`hide()`](hide.md): hide them
- [`isVisible()`](../window-insets/isvisible.md): see which bars are showing
