---
type: reference
native: android.location.Location
status: partial
---

# `ALocation`

**`ALocation`** represents the result of one location fix: where (latitude, longitude, altitude), how accurate, which way and how fast when moving, and when the fix was made. The positions given by [`LocationManager`](location-manager.md)'s [`getCurrentLocation()`](location-manager/getcurrentlocation.md), [`getLastKnownLocation()`](location-manager/getlastknownlocation.md) and [`locationchange`](location-manager/locationchange-event.md) event are all this class.

It is Android's `Location` (`android.location.Location`). The web already has an interface called `Location`, so in JS an `A` is added in front of the name, see [Native classes](native-classes.md#class-and-member-names). There is no global named `Location`.

`ALocation` is a value: once created it can't be changed, the object is frozen, and every member is read-only. For a different position, create a new one.

A quantity the location provider didn't give (for example no altitude indoors, no direction when standing still) reads as `null`.

Latitude, longitude and directions are in degrees, distances and altitudes in meters, speeds in meters per second, and times in milliseconds.

**Inheritance**: no parent class.

## Constructor

[`new ALocation()`](a-location/constructor.md): creates a position from a latitude, a longitude and other quantities. Use it to work out the distance and direction between two points, or to test code without positioning.

## Static methods

| Method | Description |
| --- | --- |
| [`ALocation.distanceBetween()`](a-location/distancebetween.md) | The distance between two points, and the directions at the start and at the end |

## Instance properties

All read-only; assigning to them throws `TypeError`.

Where, and how accurate:

| Property | Description |
| --- | --- |
| [`latitude`](a-location/latitude.md) <small>read-only</small> | The latitude, in degrees |
| [`longitude`](a-location/longitude.md) <small>read-only</small> | The longitude, in degrees |
| [`accuracy`](a-location/accuracy.md) <small>read-only</small> | The horizontal accuracy, in meters |
| [`altitude`](a-location/altitude.md) <small>read-only</small> | The height above the WGS84 ellipsoid, in meters |
| [`verticalAccuracy`](a-location/verticalaccuracy.md) <small>read-only</small> | The accuracy of `altitude`, in meters |
| [`mslAltitude`](a-location/mslaltitude.md) <small>read-only</small> | The altitude above mean sea level, in meters. From Android 14 |
| [`mslAltitudeAccuracy`](a-location/mslaltitudeaccuracy.md) <small>read-only</small> | The accuracy of `mslAltitude`, in meters. From Android 14 |

When moving:

| Property | Description |
| --- | --- |
| [`bearing`](a-location/bearing.md) <small>read-only</small> | The direction of movement, in degrees clockwise from north |
| [`bearingAccuracy`](a-location/bearingaccuracy.md) <small>read-only</small> | The accuracy of `bearing`, in degrees |
| [`speed`](a-location/speed.md) <small>read-only</small> | The speed, in meters per second |
| [`speedAccuracy`](a-location/speedaccuracy.md) <small>read-only</small> | The accuracy of `speed`, in meters per second |

When, and from where:

| Property | Description |
| --- | --- |
| [`time`](a-location/time.md) <small>read-only</small> | The moment of the fix, in milliseconds since 1970, on the same clock as `Date.now()` |
| [`elapsedRealtime`](a-location/elapsedrealtime.md) <small>read-only</small> | The moment of the fix, in milliseconds, on the same clock as `performance.now()` |
| [`elapsedRealtimeUncertainty`](a-location/elapsedrealtimeuncertainty.md) <small>read-only</small> | The uncertainty of `elapsedRealtime`, in milliseconds |
| [`provider`](a-location/provider.md) <small>read-only</small> | Which location provider gave it, such as `'gps'` |
| [`isMock`](a-location/ismock.md) <small>read-only</small> | Whether it is a mock position |

The properties live on the prototype, not on the object itself: `Object.keys(location)`, `{ ...location }` and `JSON.stringify(location)` don't include them, so read them directly.

## Instance methods

| Method | Description |
| --- | --- |
| [`distanceTo()`](a-location/distanceto.md) | The distance to another point, in meters |
| [`bearingTo()`](a-location/bearingto.md) | The direction toward another point, in degrees |

## Accuracy

`accuracy`, `verticalAccuracy`, `bearingAccuracy` and `speedAccuracy` are all given at 68% confidence: there is a 68% chance that the true value lies within the measured value plus or minus this number. For example, when `accuracy` is 10, there is a 68% chance that the true position is inside a circle of radius 10 meters centered on (`latitude`, `longitude`). The smaller the number, the more accurate.

## Examples

### Working out the distance between two cities

Start from a blank app. `ALocation` needs no permission and no activity.

```js
const shanghai = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
const beijing = { latitude: 39.9042, longitude: 116.4074 };
console.log('Distance', Math.round(shanghai.distanceTo(beijing) / 1000), 'km');
console.log('Direction', shanghai.bearingTo(beijing).toFixed(1), 'degrees');
console.log(Object.isFrozen(shanghai), shanghai.accuracy);
```

**Effect**: The console prints three lines: `Distance 1066 km`, `Direction -24.1 degrees` (24.1 degrees west of north), and `true null`.

### Showing a fixed position

```js
application.locationManager.getCurrentLocation(LocationManager.GPS_PROVIDER).then((location) => {
  if (location === null) return;
  const parts = [location.latitude.toFixed(5) + ', ' + location.longitude.toFixed(5)];
  if (location.accuracy !== null) parts.push('within about ' + Math.round(location.accuracy) + ' m');
  if (location.speed !== null) parts.push('speed ' + (location.speed * 3.6).toFixed(1) + ' km/h');
  console.log(parts.join(', '));
});
```

**Effect**: Once the app has the precise location permission, the console prints one line: the latitude and longitude to 5 decimal places and the error in meters; when the position carries a speed, kilometers per hour follow.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new Location(provider)`, then `setLatitude()` and so on | `new ALocation({ provider, latitude, … })`; it can't be changed once created |
| `location.getLatitude()`, `getLongitude()`, `getTime()`, `getProvider()` | `location.latitude`, `longitude`, `time`, `provider` |
| `location.hasAltitude()` and `getAltitude()`, and likewise for the other `hasXxx()` and `getXxx()` | `location.altitude`, `null` when absent |
| `getAccuracy()` | `accuracy` |
| `getVerticalAccuracyMeters()`, `getBearingAccuracyDegrees()`, `getSpeedAccuracyMetersPerSecond()` | `verticalAccuracy`, `bearingAccuracy`, `speedAccuracy` |
| `getMslAltitudeMeters()`, `getMslAltitudeAccuracyMeters()` | `mslAltitude`, `mslAltitudeAccuracy` |
| `getElapsedRealtimeNanos()` (nanoseconds since boot) | `elapsedRealtime` (milliseconds, on the same clock as `performance.now()`) |
| `getElapsedRealtimeUncertaintyNanos()` (nanoseconds) | `elapsedRealtimeUncertainty` (milliseconds) |
| `isMock()`; on Android 11, `isFromMockProvider()` | `isMock` |
| `location.distanceTo(dest)`, `bearingTo(dest)` | `location.distanceTo(dest)`, `bearingTo(dest)`; `dest` can be any object with `latitude` and `longitude` |
| `Location.distanceBetween(startLat, startLng, endLat, endLng, results)` | `ALocation.distanceBetween(start, end)`, returning `{ distance, initialBearing, finalBearing }` |

## See also

- [`LocationManager`](location-manager.md): getting positions
- [Getting the location](../guides/location.md)
- [`performance.now()`](performance/now.md): the clock `elapsedRealtime` uses
