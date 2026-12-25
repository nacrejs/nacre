---
type: reference
native: "android.location.LocationManager#requestLocationUpdates"
---

# `LocationManager`: `requestLocationUpdates()` method

The **`requestLocationUpdates()`** method has a location provider start fixing positions continuously. From then on, each new position dispatches a [`locationchange`](locationchange-event.md) on `application.locationManager`, until [`removeUpdates()`](removeupdates.md) is called.

## Syntax

```
requestLocationUpdates(provider, { interval })
requestLocationUpdates(provider, { interval, minUpdateDistance, quality, minUpdateInterval, maxUpdates, duration, maxUpdateDelay })
```

### Parameters

**`provider`**

The name of a location provider, such as `'gps'`. Converted to a string with `String()`. It must be a provider this phone has (one in [`getProviders()`](getproviders.md)).

**`request.interval`**

Required. How often you would like a position, in milliseconds, 0 or more. Converted with `Number()`, then truncated toward zero; `null` counts as 0. Only leaving it out (or giving `undefined`) is an error. The actual interval is up to the system and may be longer or shorter.

**`request.minUpdateDistance`**

Optional. How far the position must move before a new one is sent, in meters, 0 or more, fractions allowed. Defaults to 0: positions are sent whether or not it moved.

**`request.quality`**

Optional. How accurate versus how power-saving, one of the names below. Defaults to `'balancedPowerAccuracy'`. It can only be given from Android 12.

| Name | Meaning |
| --- | --- |
| `'highAccuracy'` | As accurate as possible, possibly using more power |
| `'balancedPowerAccuracy'` | A balance between accuracy and power |
| `'lowPower'` | As power-saving as possible, possibly less accurate |

The actual difference between the values depends on the provider.

**`request.minUpdateInterval`**

Optional. The shortest time between two positions, in milliseconds, 0 or more. When other apps have the system fix positions more often, this app still doesn't receive positions more often than this. When not given, or given as `null`, it is the same as `interval`. It can only be given from Android 12.

**`request.maxUpdates`**

Optional. Stops by itself after this many positions, at least 1. When not given, or given as `null`, there is no limit. It can only be given from Android 12.

**`request.duration`**

Optional. Stops by itself this long after starting, in milliseconds, at least 1. When not given, or given as `null`, it keeps going. It can only be given from Android 12.

**`request.maxUpdateDelay`**

Optional. How long the system may hold positions back to send them together, in milliseconds, 0 or more. Defaults to 0: positions are sent as soon as they are there. When it is larger than `interval`, the system may collect several positions and send them in one `locationchange`, whose [`locations`](../location-change-event/locations.md) then has several items; this saves power. It can only be given from Android 12.

The integer members other than `minUpdateDistance` are all converted with `Number()`, then truncated toward zero. A member whose value is `undefined` counts as not given.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

- Fewer than two arguments: `Failed to execute 'requestLocationUpdates' on 'LocationManager': 2 arguments required, but only 1 present.`
- The name is the empty string: `Failed to execute 'requestLocationUpdates' on 'LocationManager': the provider name is empty`
- This phone doesn't have the provider: `Failed to execute 'requestLocationUpdates' on 'LocationManager': there is no provider named "nacre-nothing"; this device has: …`, followed by the providers this phone has, separated by ` / `.
- `request` is not an object: `Failed to execute 'requestLocationUpdates' on 'LocationManager': request must be an object, got 1000`
- `interval` not given (or given as `undefined`): `Failed to execute 'requestLocationUpdates' on 'LocationManager': request.interval is required`
- An integer member doesn't convert to a finite number: for example `Failed to execute 'requestLocationUpdates' on 'LocationManager': interval: expected a finite number, got "abc"`
- `minUpdateDistance` doesn't convert to a finite number: `Failed to execute 'requestLocationUpdates' on 'LocationManager': minUpdateDistance must be a finite number, got "far"`
- `quality` is not one of the names above: `Failed to execute 'requestLocationUpdates' on 'LocationManager': quality has no value "best"; expected one of: highAccuracy / balancedPowerAccuracy / lowPower`

**`RangeError`**

A member is smaller than its minimum:

- `interval`, `minUpdateDistance`, `minUpdateInterval` or `maxUpdateDelay` less than 0: for example `Failed to execute 'requestLocationUpdates' on 'LocationManager': interval must be at least 0, got -1`
- `maxUpdates` or `duration` less than 1: for example `Failed to execute 'requestLocationUpdates' on 'LocationManager': maxUpdates must be at least 1, got 0`

**`DOMException`**

- On Android 11, a member other than `interval` and `minUpdateDistance` is given (even with its default value), `NotSupportedError`: for example `Failed to execute 'requestLocationUpdates' on 'LocationManager': quality needs Android 12 or later`
- No location permission, `NotAllowedError`: `requestLocationUpdates: this App does not have the location permission it needs`. The error's `cause` is an `Error` whose `name` is `SecurityException`. See [Permissions](../location-manager.md#permissions).

## Description

- Calling it again for the same provider switches to the new parameters; it doesn't start a second stream.
- Several providers can be received at the same time, each on its own. The [`provider`](../location-change-event/provider.md) of `locationchange` says which provider a position came from.
- Positions keep coming until [`removeUpdates()`](removeupdates.md) is called. If positions are only wanted while an activity is visible, stop them in the activity's [`stop`](../activity/stop-event.md); see the guide [Getting the location](../../guides/location.md#receiving-positions-while-the-activity-is-visible).

## Examples

### Once a second

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  const last = e.locations[e.locations.length - 1];
  console.log(e.provider, last.latitude, last.longitude);
});
manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 1000 });
```

**Effect**: Once the app has the precise location permission, the console prints a line about once a second: `gps`, the latitude, the longitude.

### Updating only after moving 50 meters, to save power

```js
const manager = application.locationManager;
manager.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, {
  interval: 60000,
  minUpdateDistance: 50,
});
```

**Effect**: At most about once a minute, and only after the position has moved more than 50 meters.

## Corresponding Android API

`LocationManager.requestLocationUpdates(String provider, LocationRequest request, Executor executor, LocationListener listener)`; on Android 11, `requestLocationUpdates(String provider, long minTimeMs, float minDistanceM, Executor executor, LocationListener listener)`.

- The `LocationRequest` settings are written as the `request` object: `setIntervalMillis()` → `interval`, `setMinUpdateDistanceMeters()` → `minUpdateDistance`, `setQuality()` → `quality` (integer constants written as names), `setMinUpdateIntervalMillis()` → `minUpdateInterval`, `setMaxUpdates()` → `maxUpdates`, `setDurationMillis()` → `duration`, `setMaxUpdateDelayMillis()` → `maxUpdateDelay`.
- `LocationListener`'s `onLocationChanged()` became the [`locationchange`](locationchange-event.md) event on `application.locationManager`.
- One request per provider: in Java, requesting again with the same listener switches the parameters; here it goes by provider name.
- Where Java throws `SecurityException` without the permission, this throws `NotAllowedError`.

## See also

- [`locationchange`](locationchange-event.md): when positions arrive
- [`removeUpdates()`](removeupdates.md): stopping
- [Getting the location](../../guides/location.md)
