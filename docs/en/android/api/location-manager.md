---
type: reference
native: android.location.LocationManager
status: partial
---

# `LocationManager`

**`LocationManager`** represents the system's location service: it gets positions from the phone's location providers, keeps sending new positions while the app asks for them, and holds the system's location setting. There is one for the whole app, available from [`application.locationManager`](application/locationmanager.md).

A position is an [`ALocation`](a-location.md): latitude and longitude, accuracy, altitude, speed, direction, and the moment of the fix.

A **location provider** is one way the phone works out a position, identified by a name such as `'gps'`. Every method that gets positions says which provider to get them from; see [Providers](#providers) below.

Getting positions needs a location permission the user agreed to; see [Permissions](#permissions) below.

**Inheritance**: `EventTarget` → `LocationManager`

For how to ask for the permission, get one position, and keep receiving positions while an activity is visible, see the guide [Getting the location](../guides/location.md).

## Constructor

It can't be created with `new`. `new LocationManager()` throws `TypeError` with the message `Illegal constructor: LocationManager is created by the system, not by new`. Use [`application.locationManager`](application/locationmanager.md); every read returns the same object.

## Static properties

The names of the location providers, all read-only:

| Property | Description |
| --- | --- |
| [`LocationManager.GPS_PROVIDER`](location-manager/gps_provider.md) <small>read-only</small> | `'gps'`: satellite positioning |
| [`LocationManager.NETWORK_PROVIDER`](location-manager/network_provider.md) <small>read-only</small> | `'network'`: positioning from nearby cell towers and Wi-Fi |
| [`LocationManager.PASSIVE_PROVIDER`](location-manager/passive_provider.md) <small>read-only</small> | `'passive'`: doesn't fix positions itself; receives the positions other apps asked for |
| [`LocationManager.FUSED_PROVIDER`](location-manager/fused_provider.md) <small>read-only</small> | `'fused'`: combines several ways of positioning. From Android 12 |

## Instance properties

| Property | Description |
| --- | --- |
| [`isLocationEnabled`](location-manager/islocationenabled.md) <small>read-only</small> | Whether the system's location setting is on |

## Instance methods

Providers:

| Method | Description |
| --- | --- |
| [`getProviders()`](location-manager/getproviders.md) | The names of the location providers on this phone |
| [`hasProvider()`](location-manager/hasprovider.md) | Whether this phone has a given provider. From Android 12 |
| [`isProviderEnabled()`](location-manager/isproviderenabled.md) | Whether a given provider is on right now |

Positions:

| Method | Description |
| --- | --- |
| [`getLastKnownLocation()`](location-manager/getlastknownlocation.md) | A provider's last position, possibly from long ago |
| [`getCurrentLocation()`](location-manager/getcurrentlocation.md) | Asks for one fresh position; returns a `Promise` |
| [`requestLocationUpdates()`](location-manager/requestlocationupdates.md) | Starts receiving a provider's positions continuously |
| [`removeUpdates()`](location-manager/removeupdates.md) | Stops receiving a provider's positions |

## Events

| Event | Dispatched when |
| --- | --- |
| [`locationchange`](location-manager/locationchange-event.md) | A provider asked for with `requestLocationUpdates()` has new positions |
| [`locationenabledchange`](location-manager/locationenabledchange-event.md) | The system's location setting was turned on or off |
| [`providerschange`](location-manager/providerschange-event.md) | A location provider was turned on or off |

## Providers

| Name | How it fixes positions |
| --- | --- |
| `'gps'` | With satellites (satellite navigation systems such as GPS and BeiDou). Accurate outdoors; may get no fix indoors |
| `'network'` | From nearby cell towers and Wi-Fi. Less accurate than `'gps'` |
| `'fused'` | The system combines satellites, cell towers, Wi-Fi and the phone's sensors. The name exists from Android 12; whether the phone has this provider depends on the model |
| `'passive'` | Doesn't fix positions itself. When other apps have the system fix positions, this app receives those positions too |

To find out which providers a phone has, use [`getProviders()`](location-manager/getproviders.md) or [`hasProvider()`](location-manager/hasprovider.md). Passing a name the phone doesn't have to a method that gets positions throws `TypeError`, and the message lists the providers the phone has.

## Permissions

Getting positions needs the user to agree to one of the two runtime permissions below. Declare them first in `permissions` in `nacre.config.json` (see [Configuring the app](../guides/project-config.md#declaring-permissions)), then ask the user with [`activity.requestPermissions()`](activity/requestpermissions.md):

| Permission | What it gives |
| --- | --- |
| `android.permission.ACCESS_FINE_LOCATION` | The precise position |
| `android.permission.ACCESS_COARSE_LOCATION` | An approximate position |

- With neither permission, [`getLastKnownLocation()`](location-manager/getlastknownlocation.md) and [`requestLocationUpdates()`](location-manager/requestlocationupdates.md) throw `NotAllowedError` (a [`DOMException`](dom-exception.md)), and the `Promise` returned by [`getCurrentLocation()`](location-manager/getcurrentlocation.md) is rejected with it.
- With only `ACCESS_COARSE_LOCATION`, `'gps'` can't be used, again with `NotAllowedError`.
- Looking up providers and reading `isLocationEnabled` need no permission.

## Examples

### Getting one position

Start from a blank app. First declare the two location permissions in `nacre.config.json`:

```json
{
  "permissions": [
    "android.permission.ACCESS_COARSE_LOCATION",
    "android.permission.ACCESS_FINE_LOCATION"
  ]
}
```

Then in `main.js`, when the activity has been created, ask for the permissions and then for one satellite position:

```js
const FINE = 'android.permission.ACCESS_FINE_LOCATION';
const COARSE = 'android.permission.ACCESS_COARSE_LOCATION';
const manager = application.locationManager;

application.addEventListener('activitycreate', async (e) => {
  const result = await e.activity.requestPermissions([COARSE, FINE]);
  if (result[FINE] !== 'granted') {
    console.log('No permission for the precise location');
    return;
  }
  const location = await manager.getCurrentLocation(LocationManager.GPS_PROVIDER);
  if (location === null) {
    console.log('No position');
    return;
  }
  console.log('Latitude', location.latitude, 'longitude', location.longitude, 'accuracy', location.accuracy, 'm');
});
```

**Effect**

- When the activity has been created, the system shows a dialog asking whether to let the app get the location.
- After the user agrees, the console prints one line: the current latitude and longitude (degrees) and the horizontal accuracy (meters).
- When the user doesn't agree, it prints `No permission for the precise location`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `context.getSystemService(LocationManager.class)` | `application.locationManager` |
| `lm.isLocationEnabled()` | `lm.isLocationEnabled` |
| `lm.getAllProviders()` | `lm.getProviders()` |
| `lm.getProviders(true)` | `lm.getProviders({ enabledOnly: true })`; providers are not left out by whether the app has a permission, see [`getProviders()`](location-manager/getproviders.md) |
| `lm.hasProvider(provider)` | `lm.hasProvider(provider)` |
| `lm.isProviderEnabled(provider)` | `lm.isProviderEnabled(provider)` |
| `lm.getLastKnownLocation(provider)` | `lm.getLastKnownLocation(provider)` |
| `lm.getCurrentLocation(provider, request, cancellationSignal, executor, consumer)` | `await lm.getCurrentLocation(provider, { signal, quality, duration })` |
| `lm.requestLocationUpdates(provider, request, executor, listener)` | `lm.requestLocationUpdates(provider, { interval, … })`; positions come from the `locationchange` event |
| `lm.removeUpdates(listener)` | `lm.removeUpdates(provider)` |
| Receiving the `LocationManager.MODE_CHANGED_ACTION` broadcast | `lm.addEventListener('locationenabledchange', …)` |
| Receiving the `LocationManager.PROVIDERS_CHANGED_ACTION` broadcast | `lm.addEventListener('providerschange', …)` |

## See also

- [Getting the location](../guides/location.md): asking for the permission, getting one position, receiving positions continuously
- [`ALocation`](a-location.md): the positions you get
- [`LocationChangeEvent`](location-change-event.md): the event object of `locationchange`
- [Requesting runtime permissions](../guides/permissions.md)
- [`Application`](application.md): `locationManager` is on it
