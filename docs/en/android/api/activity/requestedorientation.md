---
type: reference
native: "android.app.Activity#setRequestedOrientation"
---

# `Activity`: `requestedOrientation` property

The **`requestedOrientation`** property is the orientation the activity wants the screen in: fixed portrait, fixed landscape, following how the phone is turned, and so on.

## Value

One of these strings:

| Value | Effect |
| --- | --- |
| `'unspecified'` | Not specified; the system decides |
| `'portrait'` | Portrait |
| `'landscape'` | Landscape |
| `'reversePortrait'` | Portrait, upside down |
| `'reverseLandscape'` | Landscape, the other way round |
| `'sensorPortrait'` | Portrait, either way up, following the phone's orientation sensor |
| `'sensorLandscape'` | Landscape, either way round, following the orientation sensor |
| `'sensor'` | Follows the orientation sensor, whether or not the user locked the screen orientation. Some phones don't turn to upside-down portrait |
| `'fullSensor'` | Follows the orientation sensor in all four directions, including the upside-down portrait the phone doesn't normally use |
| `'user'` | The orientation the user set in the system |
| `'userPortrait'` | Portrait; when the user turned on auto-rotate, either way up following the orientation sensor |
| `'userLandscape'` | Landscape; when the user turned on auto-rotate, either way round following the orientation sensor |
| `'fullUser'` | When the user turned on auto-rotate, turns in all four directions; when it is locked, the same as `'user'` |
| `'nosensor'` | Ignores the orientation sensor: however the phone is turned, the screen doesn't turn |
| `'behind'` | The same as the activity below it |
| `'locked'` | Locked in the current orientation |

- Readable: yes. What you read back is the value you wrote.
- Writable: yes.
- Default: `'unspecified'`.
- Only JS changes it, so there is no change event. Once the screen has actually turned, the activity dispatches [`configurationchange`](configurationchange-event.md), and [`orientation`](../configuration/orientation.md) in [`configuration`](configuration.md) becomes the new orientation.
- After writing `'landscape'` the screen turns to landscape, and after writing `'unspecified'` back it turns back to portrait.
- From Android 16, on large screens (smallest side 600 dp or more) the system ignores it.
- After the activity is destroyed it can still be read and written, reading back the last value written, but it no longer has any effect.

### Invalid values

Doesn't throw. The console prints a warning listing all valid names, and the value doesn't change:

```
[Nacre] requestedOrientation has no value "sideways"; expected one of: unspecified / landscape / portrait / user / behind / sensor / nosensor / sensorLandscape / sensorPortrait / reverseLandscape / reversePortrait / fullSensor / userLandscape / userPortrait / fullUser / locked, ignored
```

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('configurationchange', () => {
    console.log('Now', activity.configuration.orientation);
  });
  activity.requestedOrientation = 'landscape';
  console.log(activity.requestedOrientation);
});
```

**Effect**

- The console first prints `landscape`.
- With the phone held upright, the screen turns to landscape.
- Once it has turned, the console prints `Now landscape`.

## Corresponding Android API

`Activity.setRequestedOrientation(int)` and `getRequestedOrientation()`, combined into one read-write property. The values are `ActivityInfo.SCREEN_ORIENTATION_*` with the prefix removed: `SCREEN_ORIENTATION_SENSOR_LANDSCAPE` is written `'sensorLandscape'`, and so on. Java can also set it with `android:screenOrientation` in the manifest; here you write it directly on the activity.

## See also

- [`configuration`](configuration.md): the screen's current orientation
- [`configurationchange`](configurationchange-event.md): dispatched after the screen turns
- [Handling activities and their lifecycle](../../guides/activities.md#handling-configuration-changes)
