---
type: reference
native: "android.location.Location#getAccuracy"
---

# `ALocation`: `accuracy` property

The read-only **`accuracy`** property is the position's horizontal accuracy, in meters: there is a 68% chance that the true position is inside a circle of this radius centered on ([`latitude`](latitude.md), [`longitude`](longitude.md)). The smaller the number, the more accurate.

## Value

A number, in meters; or `null`: the location provider didn't give it.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- It doesn't change once the position is created.
- For positions from the system: its value depends on the provider and the surroundings.
- For positions created with [`new ALocation()`](constructor.md): `init.accuracy`, `null` when not given.

## Examples

### Waiting for the next position when it isn't accurate enough

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  const location = e.locations[e.locations.length - 1];
  if (location.accuracy === null || location.accuracy > 50) {
    console.log('Not accurate enough yet; waiting');
    return;
  }
  console.log('Accurate enough', location.latitude, location.longitude);
  manager.removeUpdates(e.provider);
});
manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 1000 });
```

**Effect**: Once the app has the precise location permission, when a position with an error within 50 meters arrives, it prints `Accurate enough` with the latitude and longitude and stops receiving positions; each position before that prints `Not accurate enough yet; waiting`.

## Corresponding Android API

`Location.hasAccuracy()` and `getAccuracy()`, combined into one property that is `null` when absent.

## See also

- [Accuracy](../a-location.md#accuracy): what the accuracy quantities mean
- [`verticalAccuracy`](verticalaccuracy.md): the accuracy of the height
