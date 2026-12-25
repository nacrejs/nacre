---
type: reference
native: "android.view.WindowInsetsController#setSystemBarsBehavior"
---

# `WindowInsetsController`: `systemBarsBehavior` property

The **`systemBarsBehavior`** property decides, once the system bars are hidden with [`hide()`](hide.md), how the user brings them back and what happens then.

## Value

One of these strings:

| Value | Effect |
| --- | --- |
| `'default'` | Swiping in from the edge where a bar was brings it out. With gesture navigation, the system gestures such as back and home work whether or not the bars are hidden |
| `'showTransientBarsBySwipe'` | Swiping in from the edge where a bar was brings it out for a moment, over the activity's content and possibly semi-transparent; after a while it hides again by itself |
| `'showBarsByTouch'` | On Android 11: a tap anywhere on the screen brings the hidden bars back. No longer supported from Android 12 |

- Readable: yes. What you read back is the value you wrote.
- Writable: yes.
- Default: `'default'`. On Android 11 it is `'showBarsByTouch'`.
- Only JS changes it, so there is no change event.
- After the activity is destroyed it can still be read and written, reading back the last value written, but it no longer has any effect.

### Invalid values

Doesn't throw. The console prints a warning listing all valid names, and the value doesn't change:

```
[Nacre] systemBarsBehavior has no value "never"; expected one of: showBarsByTouch / default / showTransientBarsBySwipe, ignored
```

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const controller = e.activity.windowInsetsController;
  controller.systemBarsBehavior = 'showTransientBarsBySwipe';
  controller.hide(['systemBars']);
  console.log(controller.systemBarsBehavior);
});
```

**Effect**

- The console prints `showTransientBarsBySwipe`.
- The status bar and navigation bar are hidden. Swiping up from the bottom edge of the screen brings the navigation bar out for a moment; after a while it hides again by itself.

## Corresponding Android API

`WindowInsetsController.setSystemBarsBehavior(int)` and `getSystemBarsBehavior()`, combined into one read-write property. The values are `BEHAVIOR_*` with the prefix removed: `BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE` is written `'showTransientBarsBySwipe'`. The deprecated `BEHAVIOR_SHOW_BARS_BY_SWIPE` in Java has the same value as `BEHAVIOR_DEFAULT`; here there is only `'default'`.

## See also

- [`hide()`](hide.md)
- [`WindowInsetsController`](../window-insets-controller.md)
