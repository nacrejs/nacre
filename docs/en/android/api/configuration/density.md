---
type: reference
native: "android.util.DisplayMetrics#density"
---

# `Configuration`: `density` property

The read-only **`density`** property is the screen's pixel density: how many pixels 1 dp is.

dp is the length unit on Android that doesn't depend on pixel density. The runtime uses it for all lengths on the screen; see [Units](../units.md).

## Value

A positive number, or `null` (the system doesn't give one).

- Read-only. Assigning to it throws `TypeError`.
- Multiplied by 160, it is the screen's dots per inch (dpi), an integer.
- It is the number the runtime uses to convert a view's dp to pixels.
- On a Pixel 6 (Android 17) it is 2.625 (420 dpi).
- It changes when the user changes "Display size" in the system settings, and [`configurationchange`](../activity/configurationchange-event.md) is dispatched on the activity.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const density = e.activity.configuration.density;
  if (density === null) return;
  const width = 1080;
  console.log(width + ' pixel-wide image', Math.round(width / density) + ' dp');
});
```

**Effect**: On a Pixel 6 it prints `1080 pixel-wide image 411 dp`.

## Corresponding Android API

`resources.getDisplayMetrics().density`. On Java's `Configuration` it is `densityDpi` (dots per inch), and `density` equals it divided by 160; `DENSITY_DPI_UNDEFINED` is written `null`.

## See also

- [Units](../units.md)
- [`Configuration`](../configuration.md)
