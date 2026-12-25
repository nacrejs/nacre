---
type: reference
native: "android.location.LocationManager#getCurrentLocation"
---

# `LocationManager`: `getCurrentLocation()` method

The **`getCurrentLocation()`** method has a location provider fix one position and returns a `Promise` that fulfills with that position once it is fixed.

## Syntax

```
getCurrentLocation(provider)
getCurrentLocation(provider, { signal, quality, duration })
```

### Parameters

**`provider`**

The name of a location provider, such as `'gps'`. Converted to a string with `String()`. It must be a provider this phone has (one in [`getProviders()`](getproviders.md)).

**`options.signal`**

Optional. An [`AbortSignal`](../abort-signal.md). When it aborts, the system stops this fix and the `Promise` is rejected with `signal.reason`. If it has already aborted at the time of the call, the `Promise` is rejected with `signal.reason` right away and nothing is fixed.

**`options.quality`**

Optional. How accurate versus how power-saving, one of these names:

| Name | Meaning |
| --- | --- |
| `'highAccuracy'` | As accurate as possible, possibly using more power |
| `'balancedPowerAccuracy'` | A balance between accuracy and power. The default |
| `'lowPower'` | As power-saving as possible, possibly less accurate |

The actual difference between the values depends on the provider. It can only be given from Android 12.

**`options.duration`**

Optional. The longest to wait, in milliseconds, at least 1. Converted with `Number()`, then truncated toward zero. When no position has been fixed by then, the `Promise` fulfills with `null`. It can only be given from Android 12.

The whole options object can be left out; `null` or `undefined` counts as left out. A member whose value is `undefined` counts as not given.

### Return value

`Promise<ALocation | null>`.

- When a position is fixed, it fulfills with an [`ALocation`](../a-location.md).
- When no position comes, it fulfills with `null`; this is not an error.
- When the system already has a recent enough position, it may give that one without fixing again.

It is rejected in these two cases:

- No location permission: a `DOMException` whose `name` is `NotAllowedError` and whose `message` is `getCurrentLocation: this App does not have the location permission it needs`. The error's `cause` is an `Error` whose `name` is `SecurityException`.
- `options.signal` aborted: `signal.reason`. When `AbortController`'s `abort()` is called without an argument, that is a `DOMException` whose `name` is `AbortError`.

### Exceptions

The following are thrown on the spot at the time of the call; nothing is fixed and no `Promise` is returned.

**`TypeError`**

- No argument at all: `Failed to execute 'getCurrentLocation' on 'LocationManager': 1 argument required, but only 0 present.`
- The name is the empty string: `Failed to execute 'getCurrentLocation' on 'LocationManager': the provider name is empty`
- This phone doesn't have the provider: `Failed to execute 'getCurrentLocation' on 'LocationManager': there is no provider named "nacre-nothing"; this device has: …`, followed by the providers this phone has, separated by ` / `.
- options is not an object: `Failed to execute 'getCurrentLocation' on 'LocationManager': options must be an object, got 5`
- `signal` is not an `AbortSignal`: `Failed to execute 'getCurrentLocation' on 'LocationManager': options.signal must be an AbortSignal, got Object`
- `quality` is not one of the names above: `Failed to execute 'getCurrentLocation' on 'LocationManager': quality has no value "best"; expected one of: highAccuracy / balancedPowerAccuracy / lowPower`
- `duration` doesn't convert to a finite number: `Failed to execute 'getCurrentLocation' on 'LocationManager': duration: expected a finite number, got "abc"`

**`RangeError`**

- `duration` is less than 1: `Failed to execute 'getCurrentLocation' on 'LocationManager': duration must be at least 1, got 0`

**`DOMException`**

- `quality` or `duration` given on Android 11, `NotSupportedError`: `Failed to execute 'getCurrentLocation' on 'LocationManager': quality needs Android 12 or later`

## Examples

### Fixing one position

```js
const manager = application.locationManager;
manager.getCurrentLocation(LocationManager.GPS_PROVIDER).then((location) => {
  if (location === null) {
    console.log('No position');
    return;
  }
  console.log(location.latitude, location.longitude, location.accuracy);
});
```

**Effect**: Once the app has the precise location permission, when a position is fixed the console prints the latitude and longitude (degrees) and the horizontal accuracy (meters).

### Waiting at most 10 seconds

```js
const manager = application.locationManager;
const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), 10000);
manager.getCurrentLocation(LocationManager.GPS_PROVIDER, { signal: controller.signal }).then(
  (location) => {
    clearTimeout(timer);
    console.log(location === null ? 'No position' : 'Got it');
  },
  (err) => {
    clearTimeout(timer);
    if (err instanceof DOMException && err.name === 'AbortError') console.log('No position after 10 seconds; giving up');
    else if (err instanceof DOMException && err.name === 'NotAllowedError') console.log('No location permission');
    else console.log('Error', err);
  },
);
```

**Effect**: When a position is fixed within 10 seconds it prints `Got it`; when none is fixed after 10 seconds, the fix stops and it prints `No position after 10 seconds; giving up`; without the permission it prints `No location permission`.

## Corresponding Android API

`LocationManager.getCurrentLocation(String provider, LocationRequest request, CancellationSignal cancellationSignal, Executor executor, Consumer<Location> consumer)`; on Android 11, the one without `LocationRequest`.

- The callback became a `Promise`.
- `CancellationSignal` became `options.signal` (an `AbortSignal`). After a cancel Java calls nothing back; here the `Promise` is rejected with `signal.reason`.
- The two `LocationRequest` settings that apply became `options.quality` (Java's integer constants such as `QUALITY_HIGH_ACCURACY` are written as names) and `options.duration`.
- Where Java throws `SecurityException` without the permission, here the `Promise` is rejected with `NotAllowedError`.

## See also

- [`getLastKnownLocation()`](getlastknownlocation.md): the last position, without fixing
- [`requestLocationUpdates()`](requestlocationupdates.md): receiving positions continuously
- [`AbortController`](../abort-controller.md)
