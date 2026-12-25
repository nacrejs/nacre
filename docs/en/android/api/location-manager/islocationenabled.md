---
type: reference
native: "android.location.LocationManager#isLocationEnabled"
---

# `LocationManager`: `isLocationEnabled` property

The read-only **`isLocationEnabled`** property says whether the system's location setting is on. This is the main switch in the system settings and in the pull-down quick settings; when the user turns it off, no app on the phone can get positions.

## Value

A boolean.

- Readable: yes. Every read asks the system for the current state.
- Writable: no. Assigning to it throws `TypeError`. The app can't turn the setting on or off for the user.
- `true`: location is on.
- `false`: location is off.
- It needs no permission; it can be read without a location permission.
- When the user turns it on or off, [`locationenabledchange`](locationenabledchange-event.md) is dispatched.

## Examples

```js
const manager = application.locationManager;

function showLocationState() {
  console.log(manager.isLocationEnabled ? 'Location is on' : 'Location is off; please turn it on in the system settings');
}

showLocationState();
manager.addEventListener('locationenabledchange', showLocationState);
```

**Effect**

- The console first prints one sentence for the current state.
- When the user turns location on or off in the system settings, it prints another one.

## Corresponding Android API

`LocationManager.isLocationEnabled()`, made a read-only property.

## See also

- [`locationenabledchange`](locationenabledchange-event.md): it changed
- [`isProviderEnabled()`](isproviderenabled.md): whether one location provider is on
