---
type: reference
native: "android.content.res.Configuration#fontScale"
---

# `Configuration`: `fontScale` property

The read-only **`fontScale`** property is the font scale the user chose in the system settings.

## Value

A positive number. `1` is the default font size, and a number greater than 1 means the user made the text larger.

- Read-only. Assigning to it throws `TypeError`.
- With the default settings on a Pixel 6 (Android 17) it is `1`.
- It changes when the user changes the font size in the system settings, and [`configurationchange`](../activity/configurationchange-event.md) is dispatched on the activity.

For whether a text's size changes with it, see [`fontScaling`](../text-view/fontscaling.md) of [`TextView`](../text-view.md).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const scale = e.activity.configuration.fontScale;
  if (scale > 1.3) console.log('The user made the text larger', scale);
});
```

**Effect**: When the user sets the font size in the system settings to a level above 1.3, this line is printed when the activity is created.

## Corresponding Android API

`Configuration.fontScale`.

## See also

- [`fontScaling`](../text-view/fontscaling.md): whether the text size follows the system's font size
- [`Configuration`](../configuration.md)
