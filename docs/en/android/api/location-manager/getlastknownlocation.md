---
type: reference
native: "android.location.LocationManager#getLastKnownLocation"
---

# `LocationManager`: `getLastKnownLocation()` method

The **`getLastKnownLocation()`** method returns the last position a location provider fixed. It doesn't make the system fix a new position, so the result is there right away, but the position may be from long ago.

## Syntax

```
getLastKnownLocation(provider)
```

### Parameters

**`provider`**

The name of a location provider, such as `'gps'`. Converted to a string with `String()`. It must be a provider this phone has (one in [`getProviders()`](getproviders.md)).

### Return value

An [`ALocation`](../a-location.md), or `null`: this provider hasn't fixed any position yet.

- The position may have been fixed because another app asked the system, and may be from before this app started. Use [`elapsedRealtime`](../a-location/elapsedrealtime.md) to work out how old it is: `performance.now() - location.elapsedRealtime` is the number of milliseconds since.

### Exceptions

**`TypeError`**

- No argument at all: `Failed to execute 'getLastKnownLocation' on 'LocationManager': 1 argument required, but only 0 present.`
- The name is the empty string: `Failed to execute 'getLastKnownLocation' on 'LocationManager': the provider name is empty`
- This phone doesn't have the provider: `Failed to execute 'getLastKnownLocation' on 'LocationManager': there is no provider named "nacre-nothing"; this device has: …`, followed by the providers this phone has, separated by ` / `.

**`DOMException`**

- No location permission, `NotAllowedError`: `getLastKnownLocation: this App does not have the location permission it needs`. The error's `cause` is an `Error` whose `name` is `SecurityException` and whose `message` is Android's original text. See [Permissions](../location-manager.md#permissions).

## Examples

### Using the last position first

```js
const manager = application.locationManager;
const last = manager.getLastKnownLocation(LocationManager.GPS_PROVIDER);
if (last !== null && last.elapsedRealtime !== null) {
  const ageSeconds = Math.round((performance.now() - last.elapsedRealtime) / 1000);
  console.log('Last position', last.latitude, last.longitude, ageSeconds + ' s ago');
} else {
  console.log('No position yet');
}
```

**Effect**: Once the app has a location permission, the console prints the last latitude and longitude and how many seconds ago they were fixed; when this provider hasn't fixed any position yet, it prints `No position yet`. Without the permission this code throws `NotAllowedError`.

## Corresponding Android API

`LocationManager.getLastKnownLocation(String provider)`. Where Java throws `SecurityException` without the permission, this throws `NotAllowedError`. A provider name this phone doesn't have throws `TypeError` on the spot here.

## See also

- [`getCurrentLocation()`](getcurrentlocation.md): asking for a fresh position
- [`ALocation`](../a-location.md)
