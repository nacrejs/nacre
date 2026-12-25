---
type: reference
native: "android.view.WindowInsetsController#setSystemBarsAppearance"
---

# `WindowInsetsController`: `systemBarsAppearance` property

The **`systemBarsAppearance`** property is how the system bars look: whether the icons on them are dark or light. When the activity's background is light, the time and battery icons in the status bar need to be dark to be readable.

## Value

An array of the names below that should be on; the ones not in it are off:

| Name | Effect when on |
| --- | --- |
| `'lightStatusBars'` | The status bar icons are dark, for a light background. When off they are light |
| `'lightNavigationBars'` | The navigation bar buttons or gesture bar are dark, for a light background. When off they are light |
| `'lightCaptionBars'` | The icons on the caption bar (the strip at the top of the window when it is shown as a desktop window that can be moved and resized) are dark. Android 15 and later |
| `'transparentCaptionBarBackground'` | The caption bar's background is transparent. Android 15 and later |

- Readable: yes. Reading gives a frozen array; changing it throws `TypeError`.
- Writable: yes. Write an array; each item is converted with `String()`, and a name repeated counts once. Writing an empty array `[]` turns them all off.
- Default: what the system gives from the activity's theme; the runtime doesn't change it. On a Pixel 6 (Android 17) it reads `['lightNavigationBars']`.
- Only JS changes it, so there is no change event.
- After the activity is destroyed it can still be read and written, reading back the last value written, but it no longer has any effect.

### Invalid values

When one name in the array isn't recognized, it doesn't throw. The console prints a warning listing all valid names, the whole assignment has no effect, and the old value stays:

```
[Nacre] systemBarsAppearance has no value "dark"; expected one of: lightStatusBars / lightNavigationBars / transparentCaptionBarBackground / lightCaptionBars, ignored
```

On Android 14 and earlier, the warning lists only `lightStatusBars / lightNavigationBars`, and writing the last two names is also invalid.

When what you write isn't an array (a string isn't accepted either), it throws `TypeError` and the value doesn't change:

```
TypeError: systemBarsAppearance: expected an array of names, got "lightStatusBars"
```

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new FrameLayout();
  page.background = new ColorDrawable('#ffffff');
  activity.contentView = page;

  const controller = activity.windowInsetsController;
  controller.systemBarsAppearance = ['lightStatusBars', 'lightNavigationBars'];
  console.log(controller.systemBarsAppearance.join(','));
});
```

**Effect**

- The console prints `lightStatusBars,lightNavigationBars`.
- On the white background, the status bar icons and the navigation bar are dark.

## Corresponding Android API

`WindowInsetsController.setSystemBarsAppearance(int appearance, int mask)` and `getSystemBarsAppearance()`, combined into one read-write property. Java uses a bitmask of `APPEARANCE_*` and picks which bits to change with `mask`; here the array you write is every name that should be on, the four names in the table are always set together, and the ones not written are turned off. The values are `APPEARANCE_*` with the prefix removed: `APPEARANCE_LIGHT_STATUS_BARS` is written `'lightStatusBars'`.

## See also

- [`WindowInsetsController`](../window-insets-controller.md)
- [`systemBarsBehavior`](systembarsbehavior.md)
