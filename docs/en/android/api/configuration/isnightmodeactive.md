---
type: reference
native: "android.content.res.Configuration#isNightModeActive"
---

# `Configuration`: `isNightModeActive` property

The read-only **`isNightModeActive`** property tells whether the system is in dark mode now.

## Value

A boolean.

- Read-only. Assigning to it throws `TypeError`.
- When the user switches dark mode in the system settings, [`configurationchange`](../activity/configurationchange-event.md) is dispatched on the activity; read [`activity.configuration`](../activity/configuration.md) again to get the new value. The activity isn't recreated and is still in the foreground.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const label = new TextView();
  label.text = 'Hello';
  label.paddingTop = 80;
  activity.contentView = label;

  const applyTheme = () => {
    const dark = activity.configuration.isNightModeActive;
    label.background = new ColorDrawable(dark ? '#000000' : '#ffffff');
    label.textColor = dark ? '#ffffff' : '#000000';
  };
  applyTheme();
  activity.addEventListener('configurationchange', applyTheme);
});
```

**Effect**: The activity's background and text colors follow the system's dark mode: white text on black in dark mode, black text on white otherwise.

## Corresponding Android API

`Configuration.isNightModeActive()`. In Java it is a method; here it is a property.

## See also

- [`configurationchange`](../activity/configurationchange-event.md)
- [Colors](../colors.md)
- [`Configuration`](../configuration.md)
