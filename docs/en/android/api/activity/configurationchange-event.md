---
type: reference
native: "androidx.activity.ComponentActivity#addOnConfigurationChangedListener"
---

# `Activity`: `configurationchange` event

The **`configurationchange`** event is dispatched when the activity's configuration changes: screen rotation, split screen, dark mode switch, font size change, language change, and so on. In the listener, read [`activity.configuration`](configuration.md) again to get the new value.

## Syntax

```
activity.addEventListener('configurationchange', (event) => { })
```

## Event object

A plain [`Event`](../event.md), which doesn't carry the new configuration. `target` is the activity. `cancelable` is `false` and `preventDefault()` has no effect.

## When it is dispatched

Dispatched after the system has changed the activity's configuration; the callback runs a little after the thing happened.

- **The activity is not recreated.** The activity, its content, and the state in JS are all still there; there is only this one extra event.
- It is this one event no matter which item changed. To know which one changed, compare with the [`Configuration`](../configuration.md) you read earlier.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  let last = activity.configuration;

  activity.addEventListener('configurationchange', () => {
    const now = activity.configuration;
    if (now.orientation !== last.orientation) console.log('Rotated', now.orientation);
    if (now.isNightModeActive !== last.isNightModeActive) console.log('Dark mode', now.isNightModeActive);
    if (now.fontScale !== last.fontScale) console.log('Font scale', now.fontScale);
    last = now;
  });
});
```

**Effect**: Turning on dark mode in the system settings prints `Dark mode true`.

## Corresponding Android API

The activity's `onConfigurationChanged(newConfig)` and `addOnConfigurationChangedListener` of AndroidX. The Java callback carries the new `Configuration`; here it doesn't, and you read `activity.configuration` in the callback. The generated project declares all configuration changes in the manifest's `configChanges`, so the system doesn't recreate the activity and only calls this callback.

## See also

- [`configuration`](configuration.md)
- [`Configuration`](../configuration.md)
- [Handle activities and their lifecycle](../../guides/activities.md)
